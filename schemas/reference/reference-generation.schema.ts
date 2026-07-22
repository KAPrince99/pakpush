import { z } from "zod";
import { GENERATION_STATUSES } from "@/features/generations/constants";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";

export const referenceGenerationIdSchema = z.string().uuid();

export const REFERENCE_USER_PROMPT_MAX_LENGTH = 500;

export const referenceUserPromptSchema = z
  .string()
  .trim()
  .max(REFERENCE_USER_PROMPT_MAX_LENGTH)
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

export const createReferenceGenerationSchema = z.discriminatedUnion(
  "modelSource",
  [
    z.object({
      referenceImageUrl: z.string().url(),
      productRef: z.string().min(1),
      modelSource: z.literal("preset"),
      modelRef: z.string().min(1),
      userPrompt: referenceUserPromptSchema,
    }),
    z.object({
      referenceImageUrl: z.string().url(),
      productRef: z.string().min(1),
      modelSource: z.literal("upload"),
      modelRef: z.string().min(1),
      modelImageUrl: z.string().url(),
      userPrompt: referenceUserPromptSchema,
    }),
  ],
);

export type CreateReferenceGenerationInput = z.infer<
  typeof createReferenceGenerationSchema
>;

export const createReferenceGenerationActionInputSchema = z.discriminatedUnion(
  "modelSource",
  [
    z.object({
      referenceFile: modelUploadSchema,
      productRef: z.string().min(1),
      modelSource: z.literal("preset"),
      modelRef: z.string().min(1),
      userPrompt: referenceUserPromptSchema,
    }),
    z.object({
      referenceFile: modelUploadSchema,
      productRef: z.string().min(1),
      modelSource: z.literal("upload"),
      modelFile: modelUploadSchema,
      userPrompt: referenceUserPromptSchema,
    }),
  ],
);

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
