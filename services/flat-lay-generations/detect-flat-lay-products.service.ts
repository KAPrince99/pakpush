import "server-only";

import { detectFlatLayProducts } from "@/lib/ai/flat-lay/detect-products";
import {
  detectFlatLayProductsActionInputSchema,
  type DetectFlatLayProductsActionInput,
  type FlatLayMultiProductDetection,
} from "@/schemas/flat-lay/product-detection.schema";

/**
 * Pre-generate multi-product detection for the Flat Lay studio.
 * Does not create a generation row or call image generation.
 */
export async function detectFlatLayProductsForUser(
  input: DetectFlatLayProductsActionInput,
): Promise<FlatLayMultiProductDetection> {
  const parsed = detectFlatLayProductsActionInputSchema.parse(input);
  return detectFlatLayProducts(parsed.imageUrls);
}
