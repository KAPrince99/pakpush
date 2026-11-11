import "server-only";

import { after } from "next/server";
import { getModelById } from "@/features/models/catalog";
import { getGenerationMode } from "@/lib/generations/mode";
import { AppError } from "@/lib/errors";
import type {
  AttachImageReferenceGenerationAssetsInput,
  CreateImageReferenceGenerationActionInput,
} from "@/schemas/image-reference/image-reference-generation.schema";
import {
  attachImageReferenceGenerationAssets,
  createImageReferenceGeneration,
  getImageReferenceGenerationById,
  markImageReferenceGenerationFailed,
  markImageReferenceGenerationGenerating,
} from "@/services/image-reference-generations";
import { processDummyImageReferenceGeneration } from "@/services/image-reference-generations/dummy-image-reference-generation.service";
import { processLiveImageReferenceGeneration } from "@/services/image-reference-generations/live-image-reference-generation.service";
import { toImageReferenceGenerationView } from "@/services/image-reference-generations/image-reference-generation-view";
import { createProject, getProjectById } from "@/services/projects";
import { uploadModelImage } from "@/services/storage";
import {
  assertHasCredits,
  getUserPlan,
  reserveCreditsForGeneration,
} from "@/services/usage";
import {
  creditsPerImage,
  estimateImageReferenceCredits,
} from "@/features/usage/credit-costs";
import type {
  ImageReferenceGeneration,
  ImageReferenceGenerationErrorCode,
  ImageReferenceGenerationView,
} from "@/types/image-reference-generation";

async function uploadImage(userId: string, file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const { fileId, publicUrl } = await uploadModelImage(userId, buffer, {
    contentType: file.type || "image/jpeg",
  });

  return { fileId, publicUrl };
}

async function resolveImageReferenceProject(
  userId: string,
  input: { projectId?: string; projectName: string },
) {
  if (input.projectId) {
    const project = await getProjectById(input.projectId, userId);

    if (!project) {
      throw AppError.notFound("Project not found.");
    }

    if (project.tool !== "image_reference") {
      throw AppError.validation(
        "This project is not an Image Reference project.",
      );
    }

    return project;
  }

  return createProject(userId, {
    tool: "image_reference",
    name: input.projectName,
  });
}

async function failJob(
  generationId: string,
  userId: string,
  error: unknown,
  errorCode: ImageReferenceGenerationErrorCode,
) {
  const fallback =
    errorCode === "upload"
      ? "Unable to upload photos."
      : errorCode === "validation"
        ? "A reference photo and a confirmed top or bottom are required."
        : "Unable to save generation assets.";
  const message = error instanceof AppError ? error.message : fallback;

  await markImageReferenceGenerationFailed(generationId, message, errorCode);

  const failed = await getImageReferenceGenerationById(generationId, userId);

  if (!failed) {
    throw error;
  }

  return toImageReferenceGenerationView(failed);
}

export async function createImageReferenceGenerationForUser(
  userId: string,
  parsed: CreateImageReferenceGenerationActionInput,
): Promise<ImageReferenceGenerationView> {
  await assertHasCredits(userId, estimateImageReferenceCredits());

  const project = await resolveImageReferenceProject(userId, parsed);
  const generation = await createImageReferenceGeneration(userId, project.id, {
    generationNote: parsed.generationNote?.trim()
      ? parsed.generationNote.trim()
      : null,
  });

  try {
    const billingPlan = await getUserPlan(userId);
    await reserveCreditsForGeneration({
      userId,
      tool: "image_reference",
      generationId: generation.id,
      amount: creditsPerImage("image_reference"),
      billingPlan,
    });
  } catch (error) {
    return failJob(
      generation.id,
      userId,
      error instanceof AppError
        ? error
        : AppError.validation("Not enough credits."),
      "validation",
    );
  }

  let assets: AttachImageReferenceGenerationAssetsInput;

  try {
    const [
      referenceUpload,
      topFrontUpload,
      topBackUpload,
      bottomFrontUpload,
      bottomBackUpload,
      modelUpload,
    ] = await Promise.all([
      uploadImage(userId, parsed.referenceFile),
      parsed.topFrontFile
        ? uploadImage(userId, parsed.topFrontFile)
        : Promise.resolve(null),
      parsed.topBackFile
        ? uploadImage(userId, parsed.topBackFile)
        : Promise.resolve(null),
      parsed.bottomFrontFile
        ? uploadImage(userId, parsed.bottomFrontFile)
        : Promise.resolve(null),
      parsed.bottomBackFile
        ? uploadImage(userId, parsed.bottomBackFile)
        : Promise.resolve(null),
      parsed.modelSource === "upload" && parsed.modelFile
        ? uploadImage(userId, parsed.modelFile)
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
    return failJob(generation.id, userId, error, "upload");
  }

  let ready: ImageReferenceGeneration;

  try {
    ready = await attachImageReferenceGenerationAssets(
      generation.id,
      assets,
      userId,
    );
  } catch (error) {
    return failJob(generation.id, userId, error, "save");
  }

  try {
    ready = await markImageReferenceGenerationGenerating(ready.id);
  } catch (error) {
    return failJob(generation.id, userId, error, "validation");
  }

  if (getGenerationMode() === "dummy") {
    return toImageReferenceGenerationView(
      await processDummyImageReferenceGeneration(ready.id),
    );
  }

  after(() => processLiveImageReferenceGeneration(ready.id));
  return toImageReferenceGenerationView(ready);
}
