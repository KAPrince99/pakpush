import "server-only";

import { detectFlatLayProducts } from "@/lib/ai/flat-lay/detect-products";
import { createAiObservabilityContext } from "@/lib/ai/posthog-openai";
import {
  detectFlatLayProductsActionInputSchema,
  type DetectFlatLayProductsActionInput,
  type FlatLayMultiProductDetection,
} from "@/schemas/flat-lay/product-detection.schema";
import type { Actor } from "@/services/actors";

/**
 * Pre-generate multi-product detection for Flat Lay.
 * Does not create a generation row or call image generation.
 */
export async function detectFlatLayProductsForActor(
  actor: Actor,
  input: DetectFlatLayProductsActionInput,
): Promise<FlatLayMultiProductDetection> {
  const parsed = detectFlatLayProductsActionInputSchema.parse(input);
  return detectFlatLayProducts(
    parsed.imageUrls,
    createAiObservabilityContext(actor.userId, crypto.randomUUID()),
  );
}
