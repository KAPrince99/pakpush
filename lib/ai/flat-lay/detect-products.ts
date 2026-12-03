import "server-only";

import {
  FLAT_LAY_MAX_PRODUCT_IMAGES,
  FLAT_LAY_MIN_PRODUCT_IMAGES,
} from "@/features/flat-lay/constants";
import { detectFlatLayProduct } from "@/lib/ai/flat-lay/detect-product";
import type { AiObservabilityContext } from "@/lib/ai/posthog-openai";
import { AppError } from "@/lib/errors";
import {
  flatLayMultiProductDetectionSchema,
  type FlatLayCompositionType,
  type FlatLayDetectedProduct,
  type FlatLayMultiProductDetection,
  type FlatLayProductDetection,
} from "@/schemas/flat-lay/product-detection.schema";

/**
 * All clothing (2+) → outfit. Anything else (mixed categories, non-clothing) → multi_product.
 */
export function deriveFlatLayCompositionType(
  products: Array<Pick<FlatLayProductDetection, "category">>,
): FlatLayCompositionType {
  if (
    products.length >= FLAT_LAY_MIN_PRODUCT_IMAGES &&
    products.every((product) => product.category === "clothing")
  ) {
    return "outfit";
  }

  return "multi_product";
}

/**
 * Detect each product image independently, then derive composition type.
 * Does not classify the set as a single outfit product.
 */
export async function detectFlatLayProducts(
  imageUrls: string[],
  observability?: AiObservabilityContext,
): Promise<FlatLayMultiProductDetection> {
  if (
    imageUrls.length < FLAT_LAY_MIN_PRODUCT_IMAGES ||
    imageUrls.length > FLAT_LAY_MAX_PRODUCT_IMAGES
  ) {
    throw AppError.validation(
      `Upload between ${FLAT_LAY_MIN_PRODUCT_IMAGES} and ${FLAT_LAY_MAX_PRODUCT_IMAGES} product photos.`,
    );
  }

  for (const [index, url] of imageUrls.entries()) {
    if (!url.trim()) {
      throw AppError.validation(
        `Product photo ${index + 1} is missing a valid image URL.`,
      );
    }
  }

  const detections = await Promise.all(
    imageUrls.map((url) => detectFlatLayProduct(url, observability)),
  );

  const products: FlatLayDetectedProduct[] = detections.map(
    (detection, imageIndex) => ({
      ...detection,
      imageIndex,
    }),
  );

  return flatLayMultiProductDetectionSchema.parse({
    products,
    compositionType: deriveFlatLayCompositionType(products),
  });
}
