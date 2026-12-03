import "server-only";

import { estimateAiCaptionCredits } from "@/features/usage/credit-costs";
import { generateProductCaption } from "@/lib/ai/caption/generate";
import { createAiObservabilityContext } from "@/lib/ai/posthog-openai";
import { resolveCaptionContext } from "@/lib/ai/caption/resolve-caption-context";
import {
  generateCaptionInputSchema,
  type GenerateCaptionInput,
  type GenerateCaptionResponse,
} from "@/schemas/caption/generate-caption.schema";
import {
  chargeSuccessfulImageCredit,
  getUserPlan,
  releaseGenerationReservation,
  reserveCreditsForGeneration,
} from "@/services/usage";

export async function generateCaptionForUser(
  userId: string,
  rawInput: GenerateCaptionInput,
): Promise<GenerateCaptionResponse> {
  const input = generateCaptionInputSchema.parse(rawInput);
  const context = await resolveCaptionContext({
    userId,
    imageUrls: input.imageUrls,
    platform: input.platform,
    instructions: input.instructions,
    existingCaption: input.existingCaption,
  });

  const captionChargeId = crypto.randomUUID();
  const amount = estimateAiCaptionCredits();
  const billingPlan = await getUserPlan(userId);

  await reserveCreditsForGeneration({
    userId,
    tool: "ai_caption",
    generationId: captionChargeId,
    amount,
    billingPlan,
    note: "AI caption generate",
  });

  try {
    const caption = await generateProductCaption(
      context,
      createAiObservabilityContext(userId, captionChargeId),
    );
    await chargeSuccessfulImageCredit({
      userId,
      tool: "ai_caption",
      generationId: captionChargeId,
      imageSlot: "output",
      amount,
      note: "AI caption generate",
    });
    return { caption };
  } catch (error) {
    try {
      await releaseGenerationReservation({
        userId,
        tool: "ai_caption",
        generationId: captionChargeId,
        note: "AI caption generate failed",
      });
    } catch {
      // Prefer the original caption/OpenAI error for the client.
    }
    throw error;
  }
}
