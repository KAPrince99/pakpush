import { z } from "zod";
import { GENERATION_STATUSES } from "@/features/generations/constants";
import { clothingUploadSchema } from "@/schemas/clothing/clothing-upload.schema";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import { productUploadSchema } from "@/schemas/products/product-upload.schema";

export const referenceGenerationIdSchema = z.string().uuid();

export const REFERENCE_USER_PROMPT_MAX_LENGTH = 500;

export const referenceUserPromptSchema = z
  .string()
  .trim()
  .max(REFERENCE_USER_PROMPT_MAX_LENGTH)
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

const clothingImageUrlSchema = z.string().url().optional();
const productImageUrlSchema = z.string().url().optional();

const productFields = {
  productRef: z.string().min(1),
  productImageUrl: productImageUrlSchema,
};

export const createReferenceGenerationSchema = z.discriminatedUnion(
  "modelSource",
  [
    z.object({
      referenceImageUrl: z.string().url(),
      ...productFields,
      modelSource: z.literal("preset"),
      modelRef: z.string().min(1),
      userPrompt: referenceUserPromptSchema,
      clothingImageUrl: clothingImageUrlSchema,
    }),
    z.object({
      referenceImageUrl: z.string().url(),
      ...productFields,
      modelSource: z.literal("upload"),
      modelRef: z.string().min(1),
      modelImageUrl: z.string().url(),
      userPrompt: referenceUserPromptSchema,
      clothingImageUrl: clothingImageUrlSchema,
    }),
  ],
);

export type CreateReferenceGenerationInput = z.infer<
  typeof createReferenceGenerationSchema
>;

const clothingFileField = {
  clothingFile: clothingUploadSchema.optional(),
};

const userPromptField = {
  userPrompt: referenceUserPromptSchema,
};

export const createReferenceGenerationActionInputSchema = z.union([
  z.object({
    referenceFile: modelUploadSchema,
    productSource: z.literal("preset"),
    productRef: z.string().min(1),
    modelSource: z.literal("preset"),
    modelRef: z.string().min(1),
    ...userPromptField,
    ...clothingFileField,
  }),
  z.object({
    referenceFile: modelUploadSchema,
    productSource: z.literal("preset"),
    productRef: z.string().min(1),
    modelSource: z.literal("upload"),
    modelFile: modelUploadSchema,
    ...userPromptField,
    ...clothingFileField,
  }),
  z.object({
    referenceFile: modelUploadSchema,
    productSource: z.literal("upload"),
    productFile: productUploadSchema,
    modelSource: z.literal("preset"),
    modelRef: z.string().min(1),
    ...userPromptField,
    ...clothingFileField,
  }),
  z.object({
    referenceFile: modelUploadSchema,
    productSource: z.literal("upload"),
    productFile: productUploadSchema,
    modelSource: z.literal("upload"),
    modelFile: modelUploadSchema,
    ...userPromptField,
    ...clothingFileField,
  }),
]);

export type CreateReferenceGenerationActionInput = z.infer<
  typeof createReferenceGenerationActionInputSchema
>;

export const updateReferenceGenerationStatusSchema = z.object({
  generationId: referenceGenerationIdSchema,
  status: z.enum(GENERATION_STATUSES),
  outputUrl: z.string().url().nullable().optional(),
  error: z.string().min(1).nullable().optional(),
});

export const listLibraryReferenceGenerationsSchema = z.object({
  limit: z.number().int().min(1).max(50).default(12),
  offset: z.number().int().min(0).default(0),
});
