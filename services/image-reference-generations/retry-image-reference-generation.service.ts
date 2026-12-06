import "server-only";

import { AppError, toSafeError } from "@/lib/errors";
import { imageReferenceGenerationIdSchema } from "@/schemas/image-reference/image-reference-generation.schema";
import type { Actor } from "@/services/actors";
import {
  claimImageReferenceOperation,
  fingerprintImageReferenceRetryInput,
  markImageReferenceOperationFailed,
  markImageReferenceOperationSucceeded,
} from "@/services/image-reference-generations/image-reference-operations.service";
import { getImageReferenceGenerationById } from "@/services/image-reference-generations/image-reference-generation-read.service";
import { toImageReferenceGenerationView } from "@/services/image-reference-generations/image-reference-generation-view";
import { retryImageReferenceGeneration } from "@/services/image-reference-generations/image-reference-generation-write.service";
import { scheduleImageReferenceJob } from "@/services/image-reference-generations/schedule-image-reference-job";
import type { ImageReferenceGenerationView } from "@/types/image-reference-generation";

export async function retryImageReferenceGenerationForActor(
  actor: Actor,
  generationId: string,
  idempotencyKey: string,
): Promise<ImageReferenceGenerationView> {
  const key = idempotencyKey.trim();
  if (!key) {
    throw AppError.validation("Idempotency-Key is required.");
  }

  const parsedId = imageReferenceGenerationIdSchema.parse(generationId);
  const inputFingerprint = fingerprintImageReferenceRetryInput(parsedId);
  const claim = await claimImageReferenceOperation({
    actor,
    idempotencyKey: key,
    inputFingerprint,
    kind: "retry",
  });

  if (claim.kind === "replay") {
    const existing = await getImageReferenceGenerationById(
      claim.generationId,
      actor.userId,
    );
    if (!existing) {
      throw AppError.notFound("Generation not found.");
    }
    return toImageReferenceGenerationView(existing);
  }

  try {
    const generation = await retryImageReferenceGeneration(
      actor.userId,
      parsedId,
    );

    if (generation.status === "completed") {
      const view = toImageReferenceGenerationView(generation);
      await markImageReferenceOperationSucceeded({
        operationId: claim.operation.id,
        generationId: view.id,
      });
      return view;
    }

    const dummy = await scheduleImageReferenceJob(generation.id);
    const view = toImageReferenceGenerationView(dummy ?? generation);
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
      // Prefer the original retry error for the client.
    }
    throw error;
  }
}
