import { z } from "zod";
import { clothingUploadSchema } from "@/schemas/clothing/clothing-upload.schema";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import { productUploadSchema } from "@/schemas/products/product-upload.schema";
import { PROJECT_TOOLS } from "@/schemas/projects/project.schema";
import { GENERATION_STATUSES } from "@/features/generations/constants";

export const generationIdSchema = z.string().uuid();

const clothingImageUrlSchema = z.string().url().optional();
const productImageUrlSchema = z.string().url().optional();

const productFields = {
  productRef: z.string().min(1),
  productImageUrl: productImageUrlSchema,
};

export const createGenerationSchema = z.discriminatedUnion("modelSource", [
  z.object({
    ...productFields,
    modelSource: z.literal("preset"),
    modelRef: z.string().min(1),
    clothingImageUrl: clothingImageUrlSchema,
  }),
  z.object({
    ...productFields,
    modelSource: z.literal("upload"),
    modelRef: z.string().min(1),
    modelImageUrl: z.string().url(),
    clothingImageUrl: clothingImageUrlSchema,
  }),
]);

export const updateGenerationStatusSchema = z.object({
  generationId: generationIdSchema,
  status: z.enum(GENERATION_STATUSES),
  outputUrl: z.string().url().nullable().optional(),
  error: z.string().min(1).nullable().optional(),
});

export const listGenerationsSchema = z.object({
  limit: z.number().int().min(1).max(100).default(20),
});

export const listLibraryGenerationsSchema = z.object({
  limit: z.number().int().min(1).max(50).default(12),
  offset: z.number().int().min(0).default(0),
  tools: z.array(z.enum(PROJECT_TOOLS)).optional(),
  search: z.string().trim().max(80).optional(),
});

export type CreateGenerationInput = z.infer<typeof createGenerationSchema>;
export type UpdateGenerationStatusInput = z.infer<
  typeof updateGenerationStatusSchema
>;
export type ListGenerationsInput = z.infer<typeof listGenerationsSchema>;
export type ListLibraryGenerationsInput = z.infer<
  typeof listLibraryGenerationsSchema
>;

const clothingFileField = {
  clothingFile: clothingUploadSchema.optional(),
};

export const createGenerationActionInputSchema = z.union([
  z.object({
    productSource: z.literal("preset"),
    productRef: z.string().min(1),
    modelSource: z.literal("preset"),
    modelRef: z.string().min(1),
    ...clothingFileField,
  }),
  z.object({
    productSource: z.literal("preset"),
    productRef: z.string().min(1),
    modelSource: z.literal("upload"),
    modelFile: modelUploadSchema,
    ...clothingFileField,
  }),
  z.object({
    productSource: z.literal("upload"),
    productFile: productUploadSchema,
    modelSource: z.literal("preset"),
    modelRef: z.string().min(1),
    ...clothingFileField,
  }),
  z.object({
    productSource: z.literal("upload"),
    productFile: productUploadSchema,
    modelSource: z.literal("upload"),
    modelFile: modelUploadSchema,
    ...clothingFileField,
  }),
]);

export type CreateGenerationActionInput = z.infer<
  typeof createGenerationActionInputSchema
>;
