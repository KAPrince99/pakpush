"use server";

import { after } from "next/server";
import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { AppError } from "@/lib/errors";
import { getGenerationMode } from "@/lib/generations/mode";
import {
  createFlatLayGenerationActionInputSchema,
  type AttachFlatLayGenerationAssetsInput,
  type CreateFlatLayGenerationActionInput,
} from "@/schemas/flat-lay/flat-lay-generation.schema";
import {
  attachFlatLayGenerationAssets,
  createFlatLayGeneration,
  getFlatLayGenerationById,
  markFlatLayGenerationFailed,
  markFlatLayGenerationDetecting,
} from "@/services/flat-lay-generations";
import { processDummyFlatLayGeneration } from "@/services/flat-lay-generations/dummy-flat-lay-generation.service";
import { processLiveFlatLayGeneration } from "@/services/flat-lay-generations/live-flat-lay-generation.service";
import { createProject, getProjectById } from "@/services/projects";
import { uploadModelImage } from "@/services/storage";
import { syncCurrentUser } from "@/services/users/user.service";
import type {
  FlatLayGeneration,
  FlatLayGenerationErrorCode,
} from "@/types/flat-lay-generation";

async function uploadImage(userId: string, file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const { fileId, publicUrl } = await uploadModelImage(userId, buffer, {
    contentType: file.type || "image/jpeg",
  });

  return { fileId, publicUrl };
}

async function resolveFlatLayProject(
  userId: string,
  input: { projectId?: string; projectName: string },
) {
  if (input.projectId) {
    const project = await getProjectById(input.projectId, userId);

    if (!project) {
      throw AppError.notFound("Project not found.");
    }

    if (project.tool !== "flat_lay") {
      throw AppError.validation("This project is not a Flat Lay project.");
    }

    return project;
  }

  return createProject(userId, {
    tool: "flat_lay",
    name: input.projectName,
  });
}

async function failJob(
  generationId: string,
  userId: string,
  error: unknown,
  errorCode: FlatLayGenerationErrorCode,
) {
  const fallback =
    errorCode === "upload"
      ? "Unable to upload photos."
      : errorCode === "validation"
        ? "A product image is required."
        : "Unable to save generation assets.";
  const message = error instanceof AppError ? error.message : fallback;

  await markFlatLayGenerationFailed(generationId, message, errorCode);

  const failed = await getFlatLayGenerationById(generationId, userId);

  if (!failed) {
    throw error;
  }

  return failed;
}

export async function createFlatLayGenerationAction(
  input: CreateFlatLayGenerationActionInput,
): Promise<ActionResult<FlatLayGeneration>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = createFlatLayGenerationActionInputSchema.parse(input);
    const project = await resolveFlatLayProject(user.id, parsed);
    const generation = await createFlatLayGeneration(user.id, project.id);

    let assets: AttachFlatLayGenerationAssetsInput;

    try {
      const [topFrontUpload, topBackUpload, bottomFrontUpload, bottomBackUpload] =
        await Promise.all([
          uploadImage(user.id, parsed.topFrontFile),
          parsed.topBackFile
            ? uploadImage(user.id, parsed.topBackFile)
            : Promise.resolve(null),
          parsed.bottomFrontFile
            ? uploadImage(user.id, parsed.bottomFrontFile)
            : Promise.resolve(null),
          parsed.bottomBackFile
            ? uploadImage(user.id, parsed.bottomBackFile)
            : Promise.resolve(null),
        ]);

      assets = {
        topFrontUrl: topFrontUpload.publicUrl,
        ...(topBackUpload ? { topBackUrl: topBackUpload.publicUrl } : {}),
        ...(bottomFrontUpload
          ? { bottomFrontUrl: bottomFrontUpload.publicUrl }
          : {}),
        ...(bottomBackUpload
          ? { bottomBackUrl: bottomBackUpload.publicUrl }
          : {}),
      };
    } catch (error) {
      return failJob(generation.id, user.id, error, "upload");
    }

    let ready: FlatLayGeneration;

    try {
      ready = await attachFlatLayGenerationAssets(
        generation.id,
        assets,
        user.id,
      );
    } catch (error) {
      return failJob(generation.id, user.id, error, "save");
    }

    try {
      ready = await markFlatLayGenerationDetecting(ready.id);
    } catch (error) {
      return failJob(generation.id, user.id, error, "validation");
    }

    if (getGenerationMode() === "dummy") {
      return processDummyFlatLayGeneration(ready.id);
    }

    after(() => processLiveFlatLayGeneration(ready.id));
    return ready;
  }, "createFlatLayGenerationAction");
}
