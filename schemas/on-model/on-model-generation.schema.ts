import { z } from "zod";
import { IMAGE_REFERENCE_MODEL_IDS } from "@/features/image-reference/constants";
import {
  ON_MODEL_GENERATION_ERROR_CODES,
  ON_MODEL_GENERATION_STAGES,
  ON_MODEL_SESSION_TITLE,
} from "@/features/on-model/constants";
import { GENERATION_STATUSES } from "@/features/generations/constants";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import {
  projectIdSchema,
  projectNameSchema,
} from "@/schemas/projects/project.schema";

export const onModelGenerationIdSchema = z.string().uuid();

const optionalImageUrl = z.string().url().optional();

export const attachOnModelGenerationAssetsSchema = z
  .object({
    modelSource: z.enum(["preset", "upload"]),
    modelRef: z.string().min(1),
    modelImageUrl: z.string().min(1),
    topFrontUrl: z.string().url(),
    bottomFrontUrl: z.string().url(),
    topBackUrl: optionalImageUrl,
    bottomBackUrl: optionalImageUrl,
  })
  .superRefine((value, context) => {
    if (value.topBackUrl && !value.topFrontUrl) {
      context.addIssue({
        code: "custom",
        path: ["topBackUrl"],
        message: "A top back requires a top front.",
      });
    }

    if (value.bottomBackUrl && !value.bottomFrontUrl) {
      context.addIssue({
        code: "custom",
        path: ["bottomBackUrl"],
        message: "A bottom back requires a bottom front.",
      });
    }
  });

export type AttachOnModelGenerationAssetsInput = z.infer<
  typeof attachOnModelGenerationAssetsSchema
>;

export const setOnModelGenerationStageSchema = z.object({
  status: z.enum(GENERATION_STATUSES),
  stage: z.enum(ON_MODEL_GENERATION_STAGES),
});

export const markOnModelGenerationFailedSchema = z.object({
  generationId: onModelGenerationIdSchema,
  error: z.string().min(1),
  errorCode: z.enum(ON_MODEL_GENERATION_ERROR_CODES),
});

export const createOnModelGenerationActionInputSchema = z
  .object({
    modelSource: z.enum(["preset", "upload"]),
    modelRef: z.enum(IMAGE_REFERENCE_MODEL_IDS).optional(),
    modelFile: modelUploadSchema.optional(),
    topFrontFile: modelUploadSchema,
    bottomFrontFile: modelUploadSchema,
    topBackFile: modelUploadSchema.optional(),
    bottomBackFile: modelUploadSchema.optional(),
    projectName: projectNameSchema.default(ON_MODEL_SESSION_TITLE),
    projectId: projectIdSchema.optional(),
    outputChoice: z.enum(["front", "front_and_back"]).default("front"),
  })
  .superRefine((value, context) => {
    if (value.modelSource === "preset" && !value.modelRef) {
      context.addIssue({
        code: "custom",
        path: ["modelRef"],
        message: "Select a model.",
      });
    }

    if (value.modelSource === "upload" && !value.modelFile) {
      context.addIssue({
        code: "custom",
        path: ["modelFile"],
        message: "Upload a model photo.",
      });
    }
  });

export type CreateOnModelGenerationActionInput = z.infer<
  typeof createOnModelGenerationActionInputSchema
>;
