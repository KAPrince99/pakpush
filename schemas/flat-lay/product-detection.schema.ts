import { z } from "zod";
import {
  FLAT_LAY_CLOTHING_SUBTYPES,
  FLAT_LAY_PRODUCT_CATEGORIES,
} from "@/features/flat-lay/constants";

export const flatLayProductCategorySchema = z.enum(FLAT_LAY_PRODUCT_CATEGORIES);

export const flatLayClothingSubtypeSchema = z.enum(FLAT_LAY_CLOTHING_SUBTYPES);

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
