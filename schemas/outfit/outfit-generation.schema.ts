import { z } from "zod";
import {
  OUTFIT_GENERATION_ERROR_CODES,
  OUTFIT_GENERATION_STAGES,
  OUTFIT_MODEL_IDS,
} from "@/features/outfit-reference/constants";
import { GENERATION_STATUSES, MODEL_SOURCES } from "@/features/generations/constants";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";

export const outfitGenerationIdSchema = z.string().uuid();

const optionalImageUrl = z.string().url().optional();

export const attachOutfitGenerationAssetsSchema = z
  .object({
    referenceImageUrl: z.string().url(),
    modelSource: z.enum(MODEL_SOURCES).optional(),
    modelRef: z.string().min(1).optional(),
    // Preset portraits are site-relative (`/models/Amani.png`).
    modelImageUrl: z.string().min(1).optional(),
    topFrontUrl: optionalImageUrl,
    topBackUrl: optionalImageUrl,
    bottomFrontUrl: optionalImageUrl,
    bottomBackUrl: optionalImageUrl,
  })
  .superRefine((value, context) => {
    if (!value.topFrontUrl && !value.bottomFrontUrl) {
      context.addIssue({
        code: "custom",
        message: "A confirmed top or bottom is required.",
      });
    }

    if (value.topBackUrl && !value.topFrontUrl) {
      context.addIssue({
        code: "custom",
        path: ["topBackUrl"],
        message: "A top back requires a confirmed top front.",
      });
    }

    if (value.bottomBackUrl && !value.bottomFrontUrl) {
      context.addIssue({
        code: "custom",
        path: ["bottomBackUrl"],
        message: "A bottom back requires a confirmed bottom front.",
      });
    }

    const modelFieldCount = [
      value.modelSource,
      value.modelRef,
      value.modelImageUrl,
    ].filter(Boolean).length;

    if (modelFieldCount > 0 && modelFieldCount < 3) {
      context.addIssue({
        code: "custom",
        message: "Model source, ref, and image are required together.",
      });
    }
  });

export type AttachOutfitGenerationAssetsInput = z.infer<
  typeof attachOutfitGenerationAssetsSchema
>;

export const setOutfitGenerationStageSchema = z.object({
  status: z.enum(GENERATION_STATUSES),
  stage: z.enum(OUTFIT_GENERATION_STAGES),
});

export const markOutfitGenerationFailedSchema = z.object({
  generationId: outfitGenerationIdSchema,
  error: z.string().min(1),
  errorCode: z.enum(OUTFIT_GENERATION_ERROR_CODES),
});

const garmentFiles = {
  topFrontFile: modelUploadSchema.optional(),
  topBackFile: modelUploadSchema.optional(),
  bottomFrontFile: modelUploadSchema.optional(),
  bottomBackFile: modelUploadSchema.optional(),
};

function refineGarmentFiles(
  value: {
    topFrontFile?: File;
    topBackFile?: File;
    bottomFrontFile?: File;
    bottomBackFile?: File;
  },
  context: z.RefinementCtx,
) {
  if (!value.topFrontFile && !value.bottomFrontFile) {
    context.addIssue({
      code: "custom",
      message: "A confirmed top or bottom is required.",
    });
  }

  if (value.topBackFile && !value.topFrontFile) {
    context.addIssue({
      code: "custom",
      path: ["topBackFile"],
      message: "A top back requires a confirmed top front.",
    });
  }

  if (value.bottomBackFile && !value.bottomFrontFile) {
    context.addIssue({
      code: "custom",
      path: ["bottomBackFile"],
      message: "A bottom back requires a confirmed bottom front.",
    });
  }
}

export const createOutfitGenerationActionInputSchema = z
  .object({
    referenceFile: modelUploadSchema,
    modelSource: z.enum(["none", "preset", "upload"]),
    modelRef: z.enum(OUTFIT_MODEL_IDS).optional(),
    modelFile: modelUploadSchema.optional(),
    ...garmentFiles,
  })
  .superRefine((value, context) => {
    refineGarmentFiles(value, context);

    if (value.modelSource === "preset" && !value.modelRef) {
      context.addIssue({
        code: "custom",
        path: ["modelRef"],
        message: "Select a model or skip the model step.",
      });
    }

    if (value.modelSource === "upload" && !value.modelFile) {
      context.addIssue({
        code: "custom",
        path: ["modelFile"],
        message: "Upload a model photo or skip the model step.",
      });
    }
  });

export type CreateOutfitGenerationActionInput = z.infer<
  typeof createOutfitGenerationActionInputSchema
>;

export const listLibraryOutfitGenerationsSchema = z.object({
  limit: z.number().int().min(1).max(50).default(12),
  offset: z.number().int().min(0).default(0),
});
