import "server-only";

import { AppError, toSafeError } from "@/lib/errors";
import { virtualTryOnGenerationIdSchema } from "@/schemas/virtual-try-on/virtual-try-on-generation.schema";
import type { Actor } from "@/services/actors";
import {
  claimVirtualTryOnOperation,
  fingerprintVirtualTryOnRetryInput,
  markVirtualTryOnOperationFailed,
  markVirtualTryOnOperationSucceeded,
} from "@/services/virtual-try-on-generations/virtual-try-on-operations.service";
import { getVirtualTryOnGenerationById } from "@/services/virtual-try-on-generations/virtual-try-on-generation-read.service";
import { toVirtualTryOnGenerationView } from "@/services/virtual-try-on-generations/virtual-try-on-generation-view";
import { retryVirtualTryOnGeneration } from "@/services/virtual-try-on-generations/virtual-try-on-generation-write.service";
import { scheduleVirtualTryOnJob } from "@/services/virtual-try-on-generations/schedule-virtual-try-on-job";
import type { VirtualTryOnGenerationView } from "@/types/virtual-try-on-generation";

export async function retryVirtualTryOnGenerationForActor(
  actor: Actor,
  generationId: string,
  idempotencyKey: string,
): Promise<VirtualTryOnGenerationView> {
  const key = idempotencyKey.trim();
  if (!key) {
    throw AppError.validation("Idempotency-Key is required.");
  }

  const parsedId = virtualTryOnGenerationIdSchema.parse(generationId);
  const inputFingerprint = fingerprintVirtualTryOnRetryInput(parsedId);
  const claim = await claimVirtualTryOnOperation({
    actor,
    idempotencyKey: key,
    inputFingerprint,
    kind: "retry",
  });

  if (claim.kind === "replay") {
    const existing = await getVirtualTryOnGenerationById(
      claim.generationId,
      actor.userId,
    );
    if (!existing) {
      throw AppError.notFound("Generation not found.");
    }
    return toVirtualTryOnGenerationView(existing);
  }

  try {
    const generation = await retryVirtualTryOnGeneration(
      actor.userId,
      parsedId,
    );

    if (generation.status === "completed") {
      const view = toVirtualTryOnGenerationView(generation);
      await markVirtualTryOnOperationSucceeded({
        operationId: claim.operation.id,
        generationId: view.id,
      });
      return view;
    }

    const dummy = await scheduleVirtualTryOnJob(generation.id);
    const view = toVirtualTryOnGenerationView(dummy ?? generation);
    await markVirtualTryOnOperationSucceeded({
      operationId: claim.operation.id,
      generationId: view.id,
    });
    return view;
  } catch (error) {
    const safe = toSafeError(error);
    try {
      await markVirtualTryOnOperationFailed({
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
