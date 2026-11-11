import "server-only";

import { getModelById } from "@/features/models/catalog";
import { ON_MODEL_ACTIVE_GENERATION_MESSAGE } from "@/services/on-model-generations/limits";
import { getGenerationMode } from "@/lib/generations/mode";
import { AppError } from "@/lib/errors";
import type {
  AttachOnModelGenerationAssetsInput,
  CreateOnModelGenerationActionInput,
} from "@/schemas/on-model/on-model-generation.schema";
import {
  attachOnModelGenerationAssets,
  createOnModelGeneration,
  getOnModelGenerationById,
  getProcessingOnModelGeneration,
  markOnModelGenerationFailed,
  markOnModelGenerationQueued,
} from "@/services/on-model-generations";
import { processDummyOnModelGeneration } from "@/services/on-model-generations/dummy-on-model-generation.service";
import { enqueueOnModelGeneration } from "@/services/on-model-generations/enqueue-on-model-generation";
import { toOnModelGenerationView } from "@/services/on-model-generations/on-model-generation-view";
import { createProject, getProjectById } from "@/services/projects";
import { uploadModelImage } from "@/services/storage";
import {
  assertHasCredits,
  getUserPlan,
  reserveCreditsForGeneration,
} from "@/services/usage";
import { estimateOnModelCredits } from "@/features/usage/credit-costs";
import type {
  OnModelGeneration,
  OnModelGenerationErrorCode,
  OnModelGenerationView,
} from "@/types/on-model-generation";

async function uploadImage(userId: string, file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const { fileId, publicUrl } = await uploadModelImage(userId, buffer, {
    contentType: file.type || "image/jpeg",
  });

  return { fileId, publicUrl };
}

async function resolveOnModelProject(
  userId: string,
  input: { projectId?: string; projectName: string },
) {
  if (input.projectId) {
    const project = await getProjectById(input.projectId, userId);

    if (!project) {
      throw AppError.notFound("Project not found.");
    }

    if (project.tool !== "on_model") {
      throw AppError.validation("This project is not an On-Model project.");
    }

    return project;
  }

  return createProject(userId, {
    tool: "on_model",
    name: input.projectName,
  });
}

async function failJob(
  generationId: string,
  userId: string,
  error: unknown,
  errorCode: OnModelGenerationErrorCode,
) {
  const fallback =
    errorCode === "upload"
      ? "Unable to upload photos."
      : "A model and at least one garment photo are required.";
  const message = error instanceof AppError ? error.message : fallback;

  await markOnModelGenerationFailed(generationId, message, errorCode);

  const failed = await getOnModelGenerationById(generationId, userId);

  if (!failed) {
    throw error;
  }

  return toOnModelGenerationView(failed);
}

export async function createOnModelGenerationForUser(
  userId: string,
  parsed: CreateOnModelGenerationActionInput,
): Promise<OnModelGenerationView> {
  const inProgress = await getProcessingOnModelGeneration(userId);

  if (inProgress) {
    if (getGenerationMode() === "dummy") {
      return toOnModelGenerationView(
        await processDummyOnModelGeneration(inProgress.id),
      );
    }

    return toOnModelGenerationView(inProgress);
  }

  await assertHasCredits(userId, estimateOnModelCredits(parsed.outputChoice));

  const project = await resolveOnModelProject(userId, parsed);
  let generation: OnModelGeneration;

  try {
    generation = await createOnModelGeneration(
      userId,
      project.id,
      parsed.outputChoice,
      {
        generationNote: parsed.generationNote?.trim()
          ? parsed.generationNote.trim()
          : null,
        backgroundPreset: parsed.backgroundPreset ?? null,
        backgroundSceneId: parsed.backgroundSceneId ?? null,
      },
    );
  } catch (error) {
    if (
      error instanceof AppError &&
      error.message === ON_MODEL_ACTIVE_GENERATION_MESSAGE
    ) {
      const active = await getProcessingOnModelGeneration(userId);

      if (active) {
        if (getGenerationMode() === "dummy") {
          return toOnModelGenerationView(
            await processDummyOnModelGeneration(active.id),
          );
        }

        return toOnModelGenerationView(active);
      }
    }

    throw error;
  }

  try {
    const billingPlan = await getUserPlan(userId);
    await reserveCreditsForGeneration({
      userId,
      tool: "on_model",
      generationId: generation.id,
      amount: estimateOnModelCredits(parsed.outputChoice),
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

  let assets: AttachOnModelGenerationAssetsInput;

  try {
    const [
      topFrontUpload,
      bottomFrontUpload,
      topBackUpload,
      bottomBackUpload,
      modelUpload,
    ] = await Promise.all([
      parsed.topFrontFile
        ? uploadImage(userId, parsed.topFrontFile)
        : Promise.resolve(null),
      parsed.bottomFrontFile
        ? uploadImage(userId, parsed.bottomFrontFile)
        : Promise.resolve(null),
      parsed.topBackFile
        ? uploadImage(userId, parsed.topBackFile)
        : Promise.resolve(null),
      parsed.bottomBackFile
        ? uploadImage(userId, parsed.bottomBackFile)
        : Promise.resolve(null),
      parsed.modelSource === "upload" && parsed.modelFile
        ? uploadImage(userId, parsed.modelFile)
        : Promise.resolve(null),
    ]);

    assets = {
      ...(topFrontUpload ? { topFrontUrl: topFrontUpload.publicUrl } : {}),
      ...(bottomFrontUpload
        ? { bottomFrontUrl: bottomFrontUpload.publicUrl }
        : {}),
      ...(topBackUpload ? { topBackUrl: topBackUpload.publicUrl } : {}),
      ...(bottomBackUpload ? { bottomBackUrl: bottomBackUpload.publicUrl } : {}),
      modelSource: "preset",
      modelRef: "",
      modelImageUrl: "",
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

  let ready: OnModelGeneration;

  try {
    ready = await attachOnModelGenerationAssets(generation.id, assets, userId);
  } catch (error) {
    return failJob(generation.id, userId, error, "save");
  }

  try {
    ready = await markOnModelGenerationQueued(ready.id);
  } catch (error) {
    return failJob(generation.id, userId, error, "validation");
  }

  if (getGenerationMode() === "dummy") {
    return toOnModelGenerationView(await processDummyOnModelGeneration(ready.id));
  }

  try {
    await enqueueOnModelGeneration(ready);
  } catch (error) {
    return failJob(generation.id, userId, error, "network");
  }

  return toOnModelGenerationView(ready);
}
