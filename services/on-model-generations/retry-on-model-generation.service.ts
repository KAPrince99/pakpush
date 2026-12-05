import "server-only";

import { AppError, toSafeError } from "@/lib/errors";
import { getGenerationMode } from "@/lib/generations/mode";
import { onModelGenerationIdSchema } from "@/schemas/on-model/on-model-generation.schema";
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
  markOnModelGenerationFailed,
  retryOnModelGeneration,
} from "@/services/on-model-generations/on-model-generation-write.service";
import {
  claimOnModelOperation,
  fingerprintOnModelRetryInput,
  markOnModelOperationFailed,
  markOnModelOperationSucceeded,
} from "@/services/on-model-generations/on-model-operations.service";
import type {
  OnModelGeneration,
  OnModelGenerationView,
} from "@/types/on-model-generation";

async function runRetryOnModelGeneration(
  userId: string,
  generationId: string,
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

  let generation: OnModelGeneration;

  try {
    generation = await retryOnModelGeneration(userId, generationId);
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

  if (generation.status === "completed") {
    return toOnModelGenerationView(generation);
  }

  if (getGenerationMode() === "dummy") {
    return toOnModelGenerationView(
      await processDummyOnModelGeneration(generation.id),
    );
  }

  try {
    await enqueueOnModelGeneration(generation);
  } catch (error) {
    const message =
      error instanceof AppError
        ? error.message
        : "Unable to start generation. Try again.";
    await markOnModelGenerationFailed(generation.id, message, "network");
    const failed = await getOnModelGenerationById(generation.id, userId);

    if (!failed) {
      throw error;
    }

    return toOnModelGenerationView(failed);
  }

  return toOnModelGenerationView(generation);
}

export async function retryOnModelGenerationForActor(
  actor: Actor,
  generationId: string,
  idempotencyKey: string,
): Promise<OnModelGenerationView> {
  const key = idempotencyKey.trim();
  if (!key) {
    throw AppError.validation("Idempotency-Key is required.");
  }

  const parsedId = onModelGenerationIdSchema.parse(generationId);
  const inputFingerprint = fingerprintOnModelRetryInput(parsedId);
  const claim = await claimOnModelOperation({
    actor,
    idempotencyKey: key,
    inputFingerprint,
    kind: "retry",
  });

  if (claim.kind === "replay") {
    const existing = await getOnModelGenerationById(
      claim.generationId,
      actor.userId,
    );
    if (!existing) {
      throw AppError.notFound("Generation not found.");
    }
    return toOnModelGenerationView(existing);
  }

  try {
    const view = await runRetryOnModelGeneration(actor.userId, parsedId);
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
      // Prefer the original retry error for the client.
    }
    throw error;
  }
}
