"use server";

import { runAction } from "@/lib/actions/run-action";
import { getModelById } from "@/features/models/catalog";
import { ON_MODEL_ACTIVE_GENERATION_MESSAGE } from "@/features/on-model/limits";
import { getGenerationMode } from "@/lib/generations/mode";
import {
  createOnModelGenerationActionInputSchema,
  type AttachOnModelGenerationAssetsInput,
  type CreateOnModelGenerationActionInput,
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
import { createProject, getProjectById } from "@/services/projects";
import { uploadModelImage } from "@/services/storage";
import { syncCurrentUser } from "@/services/users/user.service";
import { AppError } from "@/lib/errors";
import type { ActionResult } from "@/lib/actions/result";
import type {
  OnModelGeneration,
  OnModelGenerationErrorCode,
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
      : "A model, a top front, and a bottom front are required.";
  const message = error instanceof AppError ? error.message : fallback;

  await markOnModelGenerationFailed(generationId, message, errorCode);

  const failed = await getOnModelGenerationById(generationId, userId);

  if (!failed) {
    throw error;
  }

  return failed;
}

export async function createOnModelGenerationAction(
  input: CreateOnModelGenerationActionInput,
): Promise<ActionResult<OnModelGeneration>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const inProgress = await getProcessingOnModelGeneration(user.id);

    if (inProgress) {
      if (getGenerationMode() === "dummy") {
        return processDummyOnModelGeneration(inProgress.id);
      }

      return inProgress;
    }

    const parsed = createOnModelGenerationActionInputSchema.parse(input);
    const project = await resolveOnModelProject(user.id, parsed);
    let generation: OnModelGeneration;

    try {
      generation = await createOnModelGeneration(
        user.id,
        project.id,
        parsed.outputChoice,
      );
    } catch (error) {
      if (
        error instanceof AppError &&
        error.message === ON_MODEL_ACTIVE_GENERATION_MESSAGE
      ) {
        const active = await getProcessingOnModelGeneration(user.id);

        if (active) {
          if (getGenerationMode() === "dummy") {
            return processDummyOnModelGeneration(active.id);
          }

          return active;
        }
      }

      throw error;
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
        uploadImage(user.id, parsed.topFrontFile),
        uploadImage(user.id, parsed.bottomFrontFile),
        parsed.topBackFile
          ? uploadImage(user.id, parsed.topBackFile)
          : Promise.resolve(null),
        parsed.bottomBackFile
          ? uploadImage(user.id, parsed.bottomBackFile)
          : Promise.resolve(null),
        parsed.modelSource === "upload" && parsed.modelFile
          ? uploadImage(user.id, parsed.modelFile)
          : Promise.resolve(null),
      ]);

      assets = {
        topFrontUrl: topFrontUpload.publicUrl,
        bottomFrontUrl: bottomFrontUpload.publicUrl,
        ...(topBackUpload ? { topBackUrl: topBackUpload.publicUrl } : {}),
        ...(bottomBackUpload
          ? { bottomBackUrl: bottomBackUpload.publicUrl }
          : {}),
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
      return failJob(generation.id, user.id, error, "upload");
    }

    let ready: OnModelGeneration;

    try {
      ready = await attachOnModelGenerationAssets(generation.id, assets, user.id);
    } catch (error) {
      return failJob(generation.id, user.id, error, "save");
    }

    try {
      ready = await markOnModelGenerationQueued(ready.id);
    } catch (error) {
      return failJob(generation.id, user.id, error, "validation");
    }

    if (getGenerationMode() === "dummy") {
      return processDummyOnModelGeneration(ready.id);
    }

    try {
      await enqueueOnModelGeneration(ready);
    } catch (error) {
      return failJob(generation.id, user.id, error, "network");
    }

    return ready;
  }, "createOnModelGenerationAction");
}
