import { z } from "zod";
import {
  FLAT_LAY_CLOTHING_SUBTYPES,
  FLAT_LAY_COMPOSITION_TYPES,
  FLAT_LAY_MAX_PRODUCT_IMAGES,
  FLAT_LAY_MIN_PRODUCT_IMAGES,
  FLAT_LAY_PRODUCT_CATEGORIES,
} from "@/features/flat-lay/constants";

export const flatLayProductCategorySchema = z.enum(FLAT_LAY_PRODUCT_CATEGORIES);

export const flatLayClothingSubtypeSchema = z.enum(FLAT_LAY_CLOTHING_SUBTYPES);

export const flatLayCompositionTypeSchema = z.enum(FLAT_LAY_COMPOSITION_TYPES);

export const flatLayProductDetectionSchema = z
  .object({
    category: flatLayProductCategorySchema,
    clothingSubtype: flatLayClothingSubtypeSchema.optional(),
    productType: z.string().trim().min(1).max(200),
    recommendedPresentation: z.string().trim().min(1).max(500),
    confidence: z.number().min(0).max(1),
  })
  .superRefine((value, context) => {
    if (value.category === "clothing" && !value.clothingSubtype) {
      context.addIssue({
        code: "custom",
        path: ["clothingSubtype"],
        message: "Clothing detection needs a subtype.",
      });
    }

    if (value.category !== "clothing" && value.clothingSubtype) {
      context.addIssue({
        code: "custom",
        path: ["clothingSubtype"],
        message: "Only clothing can include a clothing subtype.",
      });
    }
  });

export type FlatLayProductDetection = z.infer<
  typeof flatLayProductDetectionSchema
>;

export const FALLBACK_FLAT_LAY_PRODUCT_DETECTION: FlatLayProductDetection = {
  category: "other",
  productType: "product",
  recommendedPresentation:
    "Centered complete product on a clean white studio background",
  confidence: 0,
};

export const flatLayDetectedProductSchema = flatLayProductDetectionSchema.and(
  z.object({
    imageIndex: z.number().int().min(0).max(FLAT_LAY_MAX_PRODUCT_IMAGES - 1),
  }),
);

export type FlatLayDetectedProduct = z.infer<
  typeof flatLayDetectedProductSchema
>;

export const flatLayMultiProductDetectionSchema = z
  .object({
    products: z
      .array(flatLayDetectedProductSchema)
      .min(FLAT_LAY_MIN_PRODUCT_IMAGES)
      .max(FLAT_LAY_MAX_PRODUCT_IMAGES),
    compositionType: flatLayCompositionTypeSchema,
  })
  .superRefine((value, context) => {
    const indexes = value.products.map((product) => product.imageIndex);
    const unique = new Set(indexes);

    if (unique.size !== indexes.length) {
      context.addIssue({
        code: "custom",
        path: ["products"],
        message: "Each detected product needs a unique image index.",
      });
      return;
    }

    for (let index = 0; index < value.products.length; index++) {
      if (!unique.has(index)) {
        context.addIssue({
          code: "custom",
          path: ["products"],
          message: "Detected product indexes must be contiguous from 0.",
        });
        return;
      }
    }
  });

export type FlatLayMultiProductDetection = z.infer<
  typeof flatLayMultiProductDetectionSchema
>;

export type FlatLayCompositionType = z.infer<
  typeof flatLayCompositionTypeSchema
>;

export const detectFlatLayProductsActionInputSchema = z.object({
  imageUrls: z
    .array(z.string().url())
    .min(FLAT_LAY_MIN_PRODUCT_IMAGES)
    .max(FLAT_LAY_MAX_PRODUCT_IMAGES),
});

export type DetectFlatLayProductsActionInput = z.infer<
  typeof detectFlatLayProductsActionInputSchema
>;
