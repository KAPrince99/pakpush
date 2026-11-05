import {
  flatLayMultiProductDetectionSchema,
  flatLayProductCategorySchema,
  flatLayProductDetectionSchema,
  type FlatLayMultiProductDetection,
  type FlatLayProductDetection,
} from "@/schemas/flat-lay/product-detection.schema";

type GenerationDetectionFields = {
  product_category?: string | null;
  product_type?: string | null;
  recommended_presentation?: string | null;
  detection_confidence?: number | null;
  detection_json?: Record<string, unknown> | null;
};

/** Parse a stored multi-product detection payload when present and valid. */
export function parseFlatLayMultiProductDetection(
  detectionJson: Record<string, unknown> | null | undefined,
): FlatLayMultiProductDetection | null {
  if (!detectionJson || !Array.isArray(detectionJson.products)) {
    return null;
  }

  const parsed = flatLayMultiProductDetectionSchema.safeParse({
    products: detectionJson.products,
    compositionType: detectionJson.compositionType,
  });

  return parsed.success ? parsed.data : null;
}

/**
 * True when the generation already has usable detection metadata
 * (single scalar columns or a valid multi payload in detection_json).
 */
export function hasSavedFlatLayDetection(
  generation: GenerationDetectionFields,
): boolean {
  if (parseFlatLayMultiProductDetection(generation.detection_json)) {
    return true;
  }

  const category = flatLayProductCategorySchema.safeParse(
    generation.product_category,
  );

  if (!category.success) {
    return false;
  }

  const single = flatLayProductDetectionSchema.safeParse({
    category: category.data,
    clothingSubtype: generation.detection_json?.clothingSubtype,
    productType: generation.product_type ?? "product",
    recommendedPresentation:
      generation.recommended_presentation ??
      "Centered complete product on a clean white studio background",
    confidence:
      typeof generation.detection_confidence === "number"
        ? generation.detection_confidence
        : 0,
  });

  return single.success;
}

export function detectionSliceFromMulti(
  multi: FlatLayMultiProductDetection,
  imageIndex: number,
): FlatLayProductDetection {
  const product =
    multi.products.find((entry) => entry.imageIndex === imageIndex) ??
    multi.products[imageIndex];

  if (!product) {
    throw new Error(`Missing detection for product ${imageIndex + 1}.`);
  }

  return flatLayProductDetectionSchema.parse({
    category: product.category,
    clothingSubtype: product.clothingSubtype,
    productType: product.productType,
    recommendedPresentation: product.recommendedPresentation,
    confidence: product.confidence,
  });
}

export function primaryDetectionFromMulti(
  multi: FlatLayMultiProductDetection,
): FlatLayProductDetection {
  return detectionSliceFromMulti(multi, 0);
}
