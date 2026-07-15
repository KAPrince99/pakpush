import { z } from "zod";
import { MODEL_GENERATION_MAX_SOURCE_PHOTOS } from "@/features/model-generation/constants";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import { GENERATION_STATUSES } from "@/features/generations/constants";

export const modelGenerationIdSchema = z.string().uuid();

export const MODEL_GENERATION_USER_PROMPT_MAX_LENGTH = 500;

export const modelGenerationUserPromptSchema = z
  .string()
  .trim()
  .max(MODEL_GENERATION_USER_PROMPT_MAX_LENGTH)
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

export const createModelGenerationActionInputSchema = z.object({
  sourceFiles: z
    .array(modelUploadSchema)
    .min(1, "Upload at least one photo.")
    .max(
      MODEL_GENERATION_MAX_SOURCE_PHOTOS,
      `You can upload up to ${MODEL_GENERATION_MAX_SOURCE_PHOTOS} photos.`,
    ),
  userPrompt: modelGenerationUserPromptSchema,
});

export const createModelGenerationSchema = z.object({
  sourceImageUrl: z.string().min(1),
  sourceImageUrls: z.array(z.string().min(1)).min(1),
  userPrompt: modelGenerationUserPromptSchema,
});

export const modelGenerationStatusSchema = z.enum(GENERATION_STATUSES);

export type CreateModelGenerationActionInput = z.infer<
  typeof createModelGenerationActionInputSchema
>;
export type CreateModelGenerationInput = z.infer<
  typeof createModelGenerationSchema
>;
