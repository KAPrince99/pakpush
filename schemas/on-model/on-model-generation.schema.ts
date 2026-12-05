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
import { ON_MODEL_BACKGROUND_SCENE_IDS } from "@/features/on-model/background-scenes";
import {
  studioBackgroundPresetFieldSchema,
  studioGenerationNoteSchema,
} from "@/schemas/studio/generation-options.schema";

export const onModelBackgroundSceneIdFieldSchema = z
  .enum(ON_MODEL_BACKGROUND_SCENE_IDS)
  .optional();

export const onModelGenerationIdSchema = z.string().uuid();

const optionalImageUrl = z.string().url().optional();

export const attachOnModelGenerationAssetsSchema = z
  .object({
    modelSource: z.enum(["preset", "upload"]),
    modelRef: z.string().min(1),
    modelImageUrl: z.string().min(1),
    topFrontUrl: optionalImageUrl,
    bottomFrontUrl: optionalImageUrl,
    topBackUrl: optionalImageUrl,
    bottomBackUrl: optionalImageUrl,
  })
  .superRefine((value, context) => {
    if (
      !value.topFrontUrl &&
      !value.bottomFrontUrl &&
      !value.topBackUrl &&
      !value.bottomBackUrl
    ) {
      context.addIssue({
        code: "custom",
        path: ["topFrontUrl"],
        message: "Upload at least one garment photo.",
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

/**
 * Create from resolved model/garment URLs (route uploads files first).
 */
export const createOnModelGenerationInputSchema = z
  .object({
    modelSource: z.enum(["preset", "upload"]),
    modelRef: z.string().min(1),
    // Preset catalog paths are relative (`/models/...`); uploads are absolute URLs.
    modelImageUrl: z.string().min(1),
    topFrontUrl: optionalImageUrl,
    bottomFrontUrl: optionalImageUrl,
    topBackUrl: optionalImageUrl,
    bottomBackUrl: optionalImageUrl,
    projectName: projectNameSchema.default(ON_MODEL_SESSION_TITLE),
    projectId: projectIdSchema.optional(),
    outputChoice: z.enum(["front", "front_and_back"]).default("front"),
    generationNote: studioGenerationNoteSchema,
    backgroundPreset: studioBackgroundPresetFieldSchema,
    backgroundSceneId: onModelBackgroundSceneIdFieldSchema,
  })
  .superRefine((value, context) => {
    if (
      value.modelSource === "preset" &&
      !(IMAGE_REFERENCE_MODEL_IDS as readonly string[]).includes(value.modelRef)
    ) {
      context.addIssue({
        code: "custom",
        path: ["modelRef"],
        message: "Select a model.",
      });
    }

    if (
      !value.topFrontUrl &&
      !value.bottomFrontUrl &&
      !value.topBackUrl &&
      !value.bottomBackUrl
    ) {
      context.addIssue({
        code: "custom",
        path: ["topFrontUrl"],
        message: "Upload at least one garment photo.",
      });
    }
  });

export type CreateOnModelGenerationInput = z.infer<
  typeof createOnModelGenerationInputSchema
>;

/** Client multipart shape before route upload-normalize (tests / FormData builder). */
export const createOnModelGenerationActionInputSchema = z
  .object({
    modelSource: z.enum(["preset", "upload"]),
    modelRef: z.enum(IMAGE_REFERENCE_MODEL_IDS).optional(),
    modelFile: modelUploadSchema.optional(),
    topFrontFile: modelUploadSchema.optional(),
    bottomFrontFile: modelUploadSchema.optional(),
    topBackFile: modelUploadSchema.optional(),
    bottomBackFile: modelUploadSchema.optional(),
    projectName: projectNameSchema.default(ON_MODEL_SESSION_TITLE),
    projectId: projectIdSchema.optional(),
    outputChoice: z.enum(["front", "front_and_back"]).default("front"),
    generationNote: studioGenerationNoteSchema,
    backgroundPreset: studioBackgroundPresetFieldSchema,
    backgroundSceneId: onModelBackgroundSceneIdFieldSchema,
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

    if (
      !value.topFrontFile &&
      !value.bottomFrontFile &&
      !value.topBackFile &&
      !value.bottomBackFile
    ) {
      context.addIssue({
        code: "custom",
        path: ["topFrontFile"],
        message: "Upload at least one garment photo.",
      });
    }
  });

export type CreateOnModelGenerationActionInput = z.infer<
  typeof createOnModelGenerationActionInputSchema
>;
