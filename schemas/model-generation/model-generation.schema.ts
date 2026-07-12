import { z } from "zod";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import { GENERATION_STATUSES } from "@/features/generations/constants";

export const modelGenerationIdSchema = z.string().uuid();

export const createModelGenerationActionInputSchema = z.object({
  sourceFile: modelUploadSchema,
});

export const createModelGenerationSchema = z.object({
  sourceImageUrl: z.string().min(1),
});

export const modelGenerationStatusSchema = z.enum(GENERATION_STATUSES);

export type CreateModelGenerationActionInput = z.infer<
  typeof createModelGenerationActionInputSchema
>;
export type CreateModelGenerationInput = z.infer<
  typeof createModelGenerationSchema
>;
