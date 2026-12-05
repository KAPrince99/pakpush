import "server-only";

import { AppError, toSafeError } from "@/lib/errors";
import { flatLayGenerationIdSchema } from "@/schemas/flat-lay/flat-lay-generation.schema";
import type { Actor } from "@/services/actors";
import {
  claimFlatLayOperation,
  fingerprintFlatLayRetryInput,
  markFlatLayOperationFailed,
  markFlatLayOperationSucceeded,
} from "@/services/flat-lay-generations/flat-lay-operations.service";
import { toFlatLayGenerationView } from "@/services/flat-lay-generations/flat-lay-generation-view";
import {
  getFlatLayGenerationById,
  retryFlatLayGeneration,
} from "@/services/flat-lay-generations/flat-lay-generation-write.service";
import { scheduleFlatLayJob } from "@/services/flat-lay-generations/schedule-flat-lay-job";
import type { FlatLayGenerationView } from "@/types/flat-lay-generation";

export async function retryFlatLayGenerationForActor(
  actor: Actor,
  generationId: string,
  idempotencyKey: string,
): Promise<FlatLayGenerationView> {
  const key = idempotencyKey.trim();
  if (!key) {
    throw AppError.validation("Idempotency-Key is required.");
  }

  const parsedId = flatLayGenerationIdSchema.parse(generationId);
  const inputFingerprint = fingerprintFlatLayRetryInput(parsedId);
  const claim = await claimFlatLayOperation({
    actor,
    idempotencyKey: key,
    inputFingerprint,
    kind: "retry",
  });

  if (claim.kind === "replay") {
    const existing = await getFlatLayGenerationById(
      claim.generationId,
      actor.userId,
    );
    if (!existing) {
      throw AppError.notFound("Generation not found.");
    }
    return toFlatLayGenerationView(existing);
  }

  try {
    const generation = await retryFlatLayGeneration(actor.userId, parsedId);

    if (generation.status === "completed") {
      const view = toFlatLayGenerationView(generation);
      await markFlatLayOperationSucceeded({
        operationId: claim.operation.id,
        generationId: view.id,
        batchId: view.batchId,
      });
      return view;
    }

    const dummy = await scheduleFlatLayJob(generation.id);
    const view = toFlatLayGenerationView(dummy ?? generation);
    await markFlatLayOperationSucceeded({
      operationId: claim.operation.id,
      generationId: view.id,
      batchId: view.batchId,
    });
    return view;
  } catch (error) {
    const safe = toSafeError(error);
    try {
      await markFlatLayOperationFailed({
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
