"use server";

import { after } from "next/server";
import { runAction } from "@/lib/actions/run-action";
import { getGenerationMode } from "@/lib/generations/mode";
import { getModelById } from "@/features/models/catalog";
import {
  createOutfitGenerationActionInputSchema,
  type AttachOutfitGenerationAssetsInput,
  type CreateOutfitGenerationActionInput,
} from "@/schemas/outfit/outfit-generation.schema";
import {
  attachOutfitGenerationAssets,
  createOutfitGeneration,
  getOutfitGenerationById,
  markOutfitGenerationFailed,
  markOutfitGenerationGenerating,
} from "@/services/outfit-generations";
import { processDummyOutfitGeneration } from "@/services/outfit-generations/dummy-outfit-generation.service";
import { processLiveOutfitGeneration } from "@/services/outfit-generations/live-outfit-generation.service";
import { uploadModelImage } from "@/services/storage";
import { syncCurrentUser } from "@/services/users/user.service";
import { AppError } from "@/lib/errors";
import type { ActionResult } from "@/lib/actions/result";
import type {
  OutfitGeneration,
  OutfitGenerationErrorCode,
} from "@/types/outfit-generation";

async function uploadImage(userId: string, file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const { fileId, publicUrl } = await uploadModelImage(userId, buffer, {
    contentType: file.type || "image/jpeg",
  });

  return { fileId, publicUrl };
}

async function failJob(
  generationId: string,
  userId: string,
  error: unknown,
  errorCode: OutfitGenerationErrorCode,
) {
  const fallback =
    errorCode === "upload"
      ? "Unable to upload photos."
      : errorCode === "validation"
        ? "A reference photo and a confirmed top or bottom are required."
        : "Unable to save generation assets.";
  const message = error instanceof AppError ? error.message : fallback;

  await markOutfitGenerationFailed(generationId, message, errorCode);

  const failed = await getOutfitGenerationById(generationId, userId);

  if (!failed) {
    throw error;
  }

  return failed;
}

export async function createOutfitGenerationAction(
  input: CreateOutfitGenerationActionInput,
): Promise<ActionResult<OutfitGeneration>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = createOutfitGenerationActionInputSchema.parse(input);
    const generation = await createOutfitGeneration(user.id);

    let assets: AttachOutfitGenerationAssetsInput;

    try {
      const [
        referenceUpload,
        topFrontUpload,
        topBackUpload,
        bottomFrontUpload,
        bottomBackUpload,
        modelUpload,
      ] = await Promise.all([
        uploadImage(user.id, parsed.referenceFile),
        parsed.topFrontFile
          ? uploadImage(user.id, parsed.topFrontFile)
          : Promise.resolve(null),
        parsed.topBackFile
          ? uploadImage(user.id, parsed.topBackFile)
          : Promise.resolve(null),
        parsed.bottomFrontFile
          ? uploadImage(user.id, parsed.bottomFrontFile)
          : Promise.resolve(null),
        parsed.bottomBackFile
          ? uploadImage(user.id, parsed.bottomBackFile)
          : Promise.resolve(null),
        parsed.modelSource === "upload" && parsed.modelFile
          ? uploadImage(user.id, parsed.modelFile)
          : Promise.resolve(null),
      ]);

      assets = {
        referenceImageUrl: referenceUpload.publicUrl,
        ...(topFrontUpload ? { topFrontUrl: topFrontUpload.publicUrl } : {}),
        ...(topBackUpload ? { topBackUrl: topBackUpload.publicUrl } : {}),
        ...(bottomFrontUpload
          ? { bottomFrontUrl: bottomFrontUpload.publicUrl }
          : {}),
        ...(bottomBackUpload
          ? { bottomBackUrl: bottomBackUpload.publicUrl }
          : {}),
      };

      if (modelUpload) {
        assets.modelSource = "upload";
        assets.modelRef = modelUpload.fileId;
        assets.modelImageUrl = modelUpload.publicUrl;
      } else if (parsed.modelSource === "preset" && parsed.modelRef) {
        const model = getModelById(parsed.modelRef);

        if (!model) {
          throw AppError.validation("Selected model was not found.");
        }

        assets.modelSource = "preset";
        assets.modelRef = model.id;
        assets.modelImageUrl = model.imageUrl;
      }
    } catch (error) {
      return failJob(generation.id, user.id, error, "upload");
    }

    let ready: OutfitGeneration;

    try {
      ready = await attachOutfitGenerationAssets(generation.id, assets, user.id);
    } catch (error) {
      return failJob(generation.id, user.id, error, "save");
    }

    try {
      ready = await markOutfitGenerationGenerating(ready.id);
    } catch (error) {
      return failJob(generation.id, user.id, error, "validation");
    }

    if (getGenerationMode() === "dummy") {
      return processDummyOutfitGeneration(ready.id);
    }

    after(() => processLiveOutfitGeneration(ready.id));
    return ready;
  }, "createOutfitGenerationAction");
}
