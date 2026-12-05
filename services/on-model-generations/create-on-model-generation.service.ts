import "server-only";

import { estimateOnModelCredits } from "@/features/usage/credit-costs";
import { AppError, toSafeError } from "@/lib/errors";
import { getGenerationMode } from "@/lib/generations/mode";
import {
  createOnModelGenerationInputSchema,
  type CreateOnModelGenerationInput,
} from "@/schemas/on-model/on-model-generation.schema";
import type { Actor } from "@/services/actors";
import { processDummyOnModelGeneration } from "@/services/on-model-generations/dummy-on-model-generation.service";
import { enqueueOnModelGeneration } from "@/services/on-model-generations/enqueue-on-model-generation";
import { ON_MODEL_ACTIVE_GENERATION_MESSAGE } from "@/services/on-model-generations/limits";
import {
  getOnModelGenerationById,
  getProcessingOnModelGeneration,
} from "@/services/on-model-generations/on-model-generation-read.service";
import { toOnModelGenerationView } from "@/services/on-model-generations/on-model-generation-view";
import {
  attachOnModelGenerationAssets,
  createOnModelGeneration,
  markOnModelGenerationFailed,
  markOnModelGenerationQueued,
} from "@/services/on-model-generations/on-model-generation-write.service";
import {
  claimOnModelOperation,
  fingerprintOnModelCreateInput,
  markOnModelOperationFailed,
  markOnModelOperationSucceeded,
} from "@/services/on-model-generations/on-model-operations.service";
import { createProject, getProjectById } from "@/services/projects";
import {
  assertHasCredits,
  getUserPlan,
  reserveCreditsForGeneration,
} from "@/services/usage";
import type {
  OnModelGeneration,
  OnModelGenerationErrorCode,
  OnModelGenerationView,
} from "@/types/on-model-generation";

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

async function runCreateOnModelGeneration(
  userId: string,
  parsed: CreateOnModelGenerationInput,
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

  let ready: OnModelGeneration;

  try {
    ready = await attachOnModelGenerationAssets(
      generation.id,
      {
        modelSource: parsed.modelSource,
        modelRef: parsed.modelRef,
        modelImageUrl: parsed.modelImageUrl,
        ...(parsed.topFrontUrl ? { topFrontUrl: parsed.topFrontUrl } : {}),
        ...(parsed.bottomFrontUrl
          ? { bottomFrontUrl: parsed.bottomFrontUrl }
          : {}),
        ...(parsed.topBackUrl ? { topBackUrl: parsed.topBackUrl } : {}),
        ...(parsed.bottomBackUrl ? { bottomBackUrl: parsed.bottomBackUrl } : {}),
      },
      userId,
    );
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

async function loadGenerationView(
  userId: string,
  generationId: string,
): Promise<OnModelGenerationView> {
  const generation = await getOnModelGenerationById(generationId, userId);
  if (!generation) {
    throw AppError.notFound("Generation not found.");
  }
  return toOnModelGenerationView(generation);
}

export async function createOnModelGenerationForActor(
  actor: Actor,
  rawInput: CreateOnModelGenerationInput,
  idempotencyKey: string,
): Promise<OnModelGenerationView> {
  const key = idempotencyKey.trim();
  if (!key) {
    throw AppError.validation("Idempotency-Key is required.");
  }

  const parsed = createOnModelGenerationInputSchema.parse(rawInput);
  const inputFingerprint = fingerprintOnModelCreateInput(parsed);
  const claim = await claimOnModelOperation({
    actor,
    idempotencyKey: key,
    inputFingerprint,
    kind: "create",
  });

  if (claim.kind === "replay") {
    return loadGenerationView(actor.userId, claim.generationId);
  }

  try {
    const view = await runCreateOnModelGeneration(actor.userId, parsed);
    await markOnModelOperationSucceeded({
      operationId: claim.operation.id,
      generationId: view.id,
    });
    return view;
  } catch (error) {
    const safe = toSafeError(error);
    try {
      await markOnModelOperationFailed({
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
