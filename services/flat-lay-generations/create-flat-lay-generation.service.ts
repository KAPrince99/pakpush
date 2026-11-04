import "server-only";

import { after } from "next/server";
import { AppError } from "@/lib/errors";
import { getGenerationMode } from "@/lib/generations/mode";
import type {
  AttachFlatLayGenerationAssetsInput,
  CreateFlatLayGenerationActionInput,
} from "@/schemas/flat-lay/flat-lay-generation.schema";
import {
  attachFlatLayGenerationAssets,
  createFlatLayGeneration,
  getFlatLayGenerationById,
  markFlatLayGenerationFailed,
} from "@/services/flat-lay-generations";
import { processDummyFlatLayGeneration } from "@/services/flat-lay-generations/dummy-flat-lay-generation.service";
import { toFlatLayGenerationView } from "@/services/flat-lay-generations/flat-lay-generation-view";
import { processLiveFlatLayGeneration } from "@/services/flat-lay-generations/live-flat-lay-generation.service";
import { createProject, getProjectById } from "@/services/projects";
import { uploadModelImage } from "@/services/storage";
import type {
  FlatLayGeneration,
  FlatLayGenerationErrorCode,
  FlatLayGenerationView,
} from "@/types/flat-lay-generation";

async function uploadImage(userId: string, file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const { publicUrl } = await uploadModelImage(userId, buffer, {
    contentType: file.type || "image/jpeg",
  });

  return { publicUrl };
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

  return toFlatLayGenerationView(failed);
}

export async function createFlatLayGenerationForUser(
  userId: string,
  parsed: CreateFlatLayGenerationActionInput,
): Promise<FlatLayGenerationView> {
  const project = await resolveFlatLayProject(userId, parsed);
  const generation = await createFlatLayGeneration(userId, project.id);
  let assets: AttachFlatLayGenerationAssetsInput;

  try {
    const [topFrontUpload, topBackUpload, bottomFrontUpload, bottomBackUpload] =
      await Promise.all([
        uploadImage(userId, parsed.topFrontFile),
        parsed.topBackFile
          ? uploadImage(userId, parsed.topBackFile)
          : Promise.resolve(null),
        parsed.bottomFrontFile
          ? uploadImage(userId, parsed.bottomFrontFile)
          : Promise.resolve(null),
        parsed.bottomBackFile
          ? uploadImage(userId, parsed.bottomBackFile)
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
    return failJob(generation.id, userId, error, "upload");
  }

  let ready: FlatLayGeneration;

  try {
    ready = await attachFlatLayGenerationAssets(
      generation.id,
      assets,
      userId,
    );
  } catch (error) {
    return failJob(generation.id, userId, error, "save");
  }

  if (getGenerationMode() === "dummy") {
    return toFlatLayGenerationView(
      await processDummyFlatLayGeneration(ready.id),
    );
  }

  after(() => processLiveFlatLayGeneration(ready.id));
  return toFlatLayGenerationView(ready);
}
