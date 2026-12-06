import "server-only";

import {
  creditsPerImage,
  estimateImageReferenceCredits,
} from "@/features/usage/credit-costs";
import { AppError, toSafeError } from "@/lib/errors";
import {
  createImageReferenceGenerationInputSchema,
  type CreateImageReferenceGenerationInput,
} from "@/schemas/image-reference/image-reference-generation.schema";
import type { Actor } from "@/services/actors";
import {
  claimImageReferenceOperation,
  fingerprintImageReferenceCreateInput,
  markImageReferenceOperationFailed,
  markImageReferenceOperationSucceeded,
} from "@/services/image-reference-generations/image-reference-operations.service";
import { getImageReferenceGenerationById } from "@/services/image-reference-generations/image-reference-generation-read.service";
import { toImageReferenceGenerationView } from "@/services/image-reference-generations/image-reference-generation-view";
import {
  attachImageReferenceGenerationAssets,
  createImageReferenceGeneration,
  markImageReferenceGenerationFailed,
  markImageReferenceGenerationGenerating,
} from "@/services/image-reference-generations/image-reference-generation-write.service";
import { scheduleImageReferenceJob } from "@/services/image-reference-generations/schedule-image-reference-job";
import { createProject, getProjectById } from "@/services/projects";
import {
  assertHasCredits,
  getUserPlan,
  reserveCreditsForGeneration,
} from "@/services/usage";
import type {
  ImageReferenceGeneration,
  ImageReferenceGenerationErrorCode,
  ImageReferenceGenerationView,
} from "@/types/image-reference-generation";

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

async function runCreateImageReferenceGeneration(
  userId: string,
  parsed: CreateImageReferenceGenerationInput,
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

  let ready: ImageReferenceGeneration;

  try {
    ready = await attachImageReferenceGenerationAssets(
      generation.id,
      {
        referenceImageUrl: parsed.referenceImageUrl,
        ...(parsed.topFrontUrl ? { topFrontUrl: parsed.topFrontUrl } : {}),
        ...(parsed.topBackUrl ? { topBackUrl: parsed.topBackUrl } : {}),
        ...(parsed.bottomFrontUrl
          ? { bottomFrontUrl: parsed.bottomFrontUrl }
          : {}),
        ...(parsed.bottomBackUrl ? { bottomBackUrl: parsed.bottomBackUrl } : {}),
        ...(parsed.modelSource !== "none" &&
        parsed.modelRef &&
        parsed.modelImageUrl
          ? {
              modelSource: parsed.modelSource,
              modelRef: parsed.modelRef,
              modelImageUrl: parsed.modelImageUrl,
            }
          : {}),
      },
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

  const dummy = await scheduleImageReferenceJob(ready.id);
  if (dummy) {
    return toImageReferenceGenerationView(dummy);
  }

  return toImageReferenceGenerationView(ready);
}

async function loadGenerationView(
  userId: string,
  generationId: string,
): Promise<ImageReferenceGenerationView> {
  const generation = await getImageReferenceGenerationById(generationId, userId);
  if (!generation) {
    throw AppError.notFound("Generation not found.");
  }
  return toImageReferenceGenerationView(generation);
}

export async function createImageReferenceGenerationForActor(
  actor: Actor,
  rawInput: CreateImageReferenceGenerationInput,
  idempotencyKey: string,
): Promise<ImageReferenceGenerationView> {
  const key = idempotencyKey.trim();
  if (!key) {
    throw AppError.validation("Idempotency-Key is required.");
  }

  const parsed = createImageReferenceGenerationInputSchema.parse(rawInput);
  const inputFingerprint = fingerprintImageReferenceCreateInput(parsed);
  const claim = await claimImageReferenceOperation({
    actor,
    idempotencyKey: key,
    inputFingerprint,
    kind: "create",
  });

  if (claim.kind === "replay") {
    return loadGenerationView(actor.userId, claim.generationId);
  }

  try {
    const view = await runCreateImageReferenceGeneration(actor.userId, parsed);
    await markImageReferenceOperationSucceeded({
      operationId: claim.operation.id,
      generationId: view.id,
    });
    return view;
  } catch (error) {
    const safe = toSafeError(error);
    try {
      await markImageReferenceOperationFailed({
        operationId: claim.operation.id,
        errorCode: safe.code,
        errorMessage: safe.message,
      });
    } catch {
      // Prefer the original create error for the client.
    }
    throw error;
  }
}
