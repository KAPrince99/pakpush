import "server-only";

import { estimateAiCaptionCredits } from "@/features/usage/credit-costs";
import { generateProductCaption } from "@/lib/ai/caption/generate";
import { createAiObservabilityContext } from "@/lib/ai/posthog-openai";
import { AppError, toSafeError } from "@/lib/errors";
import {
  generateCaptionInputSchema,
  type GenerateCaptionInput,
  type GenerateCaptionResponse,
} from "@/schemas/caption/generate-caption.schema";
import type { Actor } from "@/services/actors";
import {
  claimCaptionOperation,
  fingerprintCaptionInput,
  markCaptionOperationFailed,
  markCaptionOperationSucceeded,
} from "@/services/captions/caption-operations.service";
import { resolveCaptionContext } from "@/services/captions/resolve-caption-context";
import {
  chargeSuccessfulImageCredit,
  getUserPlan,
  releaseGenerationReservation,
  reserveCreditsForGeneration,
} from "@/services/usage";

async function failOperation(
  operationId: string,
  error: unknown,
): Promise<void> {
  const safe = toSafeError(error);
  try {
    await markCaptionOperationFailed({
      operationId,
      errorCode: safe.code,
      errorMessage: safe.message,
    });
  } catch {
    // Prefer the original error for the client.
  }
}

export async function generateCaptionForActor(
  actor: Actor,
  rawInput: GenerateCaptionInput,
  idempotencyKey: string,
): Promise<GenerateCaptionResponse> {
  const key = idempotencyKey.trim();
  if (!key) {
    throw AppError.validation("Idempotency-Key is required.");
  }

  const input = generateCaptionInputSchema.parse(rawInput);
  const inputFingerprint = fingerprintCaptionInput(input);
  const claim = await claimCaptionOperation({
    actor,
    idempotencyKey: key,
    inputFingerprint,
  });

  if (claim.kind === "replay") {
    return { caption: claim.caption };
  }

  const operationId = claim.operation.id;
  let reserved = false;

  try {
    const context = await resolveCaptionContext({
      userId: actor.userId,
      imageUrls: input.imageUrls,
      platform: input.platform,
      instructions: input.instructions,
      existingCaption: input.existingCaption,
      selectedProducts: input.selectedProducts,
    });

    const amount = estimateAiCaptionCredits();
    const billingPlan = await getUserPlan(actor.userId);

    await reserveCreditsForGeneration({
      userId: actor.userId,
      tool: "ai_caption",
      generationId: operationId,
      amount,
      billingPlan,
      note: "AI caption generate",
    });
    reserved = true;

    const caption = await generateProductCaption(
      context,
      createAiObservabilityContext(actor.userId, operationId),
    );
    await chargeSuccessfulImageCredit({
      userId: actor.userId,
      tool: "ai_caption",
      generationId: operationId,
      imageSlot: "output",
      amount,
      note: "AI caption generate",
    });
    await markCaptionOperationSucceeded({
      operationId,
      caption,
    });
    return { caption };
  } catch (error) {
    await failOperation(operationId, error);
    if (reserved) {
      try {
        await releaseGenerationReservation({
          userId: actor.userId,
          tool: "ai_caption",
          generationId: operationId,
          note: "AI caption generate failed",
        });
      } catch {
        // Prefer the original caption/OpenAI error for the client.
      }
    }
    throw error;
  }
}

/** @deprecated Prefer generateCaptionForActor. */
export async function generateCaptionForUser(
  userId: string,
  rawInput: GenerateCaptionInput,
  idempotencyKey = crypto.randomUUID(),
): Promise<GenerateCaptionResponse> {
  return generateCaptionForActor(
    { userId, kind: "user", source: "ui" },
    rawInput,
    idempotencyKey,
  );
}
