import "server-only";

import { zodResponseFormat } from "openai/helpers/zod";
import {
  aiObservabilityOptions,
  createOpenAIClient,
  type AiObservabilityContext,
} from "@/lib/ai/posthog-openai";
import { z } from "zod";
import {
  FLAT_LAY_DETECTION_CONFIDENCE_FLOOR,
} from "@/features/flat-lay/constants";
import { DETECT_FLAT_LAY_PRODUCT_SYSTEM_PROMPT } from "@/lib/ai/flat-lay/prompts/detect-product";
import { serverEnv } from "@/lib/env/server";
import { AppError, logServerError } from "@/lib/errors";
import {
  FALLBACK_FLAT_LAY_PRODUCT_DETECTION,
  flatLayClothingSubtypeSchema,
  flatLayProductCategorySchema,
  type FlatLayProductDetection,
} from "@/schemas/flat-lay/product-detection.schema";

const OPENAI_TIMEOUT_MS = 2 * 60 * 1000;
export const FLAT_LAY_DETECTION_MODEL = "gpt-4o-mini";

/** Looser shape for OpenAI structured output (refines applied in normalize). */
const flatLayProductDetectionResponseSchema = z.object({
  category: flatLayProductCategorySchema,
  clothingSubtype: flatLayClothingSubtypeSchema.optional(),
  productType: z.string().trim().min(1).max(200),
  recommendedPresentation: z.string().trim().min(1).max(500),
  confidence: z.number().min(0).max(1),
});

export { FALLBACK_FLAT_LAY_PRODUCT_DETECTION };

function getFlatLayDetectionClient() {
  if (!serverEnv.OPENAI_API_KEY) {
    throw new AppError("Image generation is not configured.", "INTERNAL", 500);
  }

  return createOpenAIClient({
    apiKey: serverEnv.OPENAI_API_KEY,
    timeout: OPENAI_TIMEOUT_MS,
  });
}

/**
 * Apply confidence floor and clothing subtype rules.
 * Low confidence always becomes the generic `other` pack.
 */
export function normalizeFlatLayProductDetection(
  value: z.infer<typeof flatLayProductDetectionResponseSchema>,
): FlatLayProductDetection {
  if (value.confidence < FLAT_LAY_DETECTION_CONFIDENCE_FLOOR) {
    return {
      ...FALLBACK_FLAT_LAY_PRODUCT_DETECTION,
      productType: value.productType || FALLBACK_FLAT_LAY_PRODUCT_DETECTION.productType,
      confidence: value.confidence,
    };
  }

  if (value.category !== "clothing") {
    return {
      category: value.category,
      productType: value.productType,
      recommendedPresentation: value.recommendedPresentation,
      confidence: value.confidence,
    };
  }

  return {
    category: "clothing",
    clothingSubtype: value.clothingSubtype ?? "other_clothing",
    productType: value.productType,
    recommendedPresentation: value.recommendedPresentation,
    confidence: value.confidence,
  };
}

/**
 * Identify the product in a public image URL for Flat Lay prompt selection.
 */
export async function detectFlatLayProduct(
  imageUrl: string,
  observability?: AiObservabilityContext,
): Promise<FlatLayProductDetection> {
  if (!imageUrl.trim()) {
    throw AppError.validation("A product image is required.");
  }

  const client = getFlatLayDetectionClient();

  try {
    const completion = await client.chat.completions.parse({
      model: FLAT_LAY_DETECTION_MODEL,
      temperature: 0,
      messages: [
        { role: "system", content: DETECT_FLAT_LAY_PRODUCT_SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Identify the main product in this image for a white-studio packshot.",
            },
            {
              type: "image_url",
              image_url: { url: imageUrl },
            },
          ],
        },
      ],
      response_format: zodResponseFormat(
        flatLayProductDetectionResponseSchema,
        "flat_lay_product_detection",
      ),
      ...aiObservabilityOptions(observability),
    });

    const message = completion.choices[0]?.message;

    if (message?.refusal || !message?.parsed) {
      logServerError(
        { refusal: message?.refusal ?? null },
        "detectFlatLayProduct.refusal",
      );
      return FALLBACK_FLAT_LAY_PRODUCT_DETECTION;
    }

    return normalizeFlatLayProductDetection(message.parsed);
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    logServerError(error, "detectFlatLayProduct");
    return FALLBACK_FLAT_LAY_PRODUCT_DETECTION;
  }
}
