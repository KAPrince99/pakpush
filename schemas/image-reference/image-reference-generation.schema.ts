import { z } from "zod";
import {
  IMAGE_REFERENCE_GENERATION_ERROR_CODES,
  IMAGE_REFERENCE_GENERATION_STAGES,
  IMAGE_REFERENCE_MODEL_IDS,
  IMAGE_REFERENCE_SESSION_TITLE,
} from "@/features/image-reference/constants";
import { GENERATION_STATUSES, MODEL_SOURCES } from "@/features/generations/constants";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import {
  projectIdSchema,
  projectNameSchema,
} from "@/schemas/projects/project.schema";
import { studioGenerationNoteSchema } from "@/schemas/studio/generation-options.schema";

export const imageReferenceGenerationIdSchema = z.string().uuid();

const optionalImageUrl = z.string().url().optional();

export const attachImageReferenceGenerationAssetsSchema = z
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

export type AttachImageReferenceGenerationAssetsInput = z.infer<
  typeof attachImageReferenceGenerationAssetsSchema
>;

export const setImageReferenceGenerationStageSchema = z.object({
  status: z.enum(GENERATION_STATUSES),
  stage: z.enum(IMAGE_REFERENCE_GENERATION_STAGES),
});

export const markImageReferenceGenerationFailedSchema = z.object({
  generationId: imageReferenceGenerationIdSchema,
  error: z.string().min(1),
  errorCode: z.enum(IMAGE_REFERENCE_GENERATION_ERROR_CODES),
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

/**
 * Create from resolved reference/garment/model URLs (route uploads files first).
 */
export const createImageReferenceGenerationInputSchema = z
  .object({
    referenceImageUrl: z.string().url(),
    modelSource: z.enum(["none", "preset", "upload"]),
    modelRef: z.string().min(1).optional(),
    // Preset portraits are site-relative (`/models/Amani.png`).
    modelImageUrl: z.string().min(1).optional(),
    topFrontUrl: optionalImageUrl,
    topBackUrl: optionalImageUrl,
    bottomFrontUrl: optionalImageUrl,
    bottomBackUrl: optionalImageUrl,
    projectName: projectNameSchema.default(IMAGE_REFERENCE_SESSION_TITLE),
    projectId: projectIdSchema.optional(),
    generationNote: studioGenerationNoteSchema,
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

    if (value.modelSource === "none") {
      if (value.modelRef || value.modelImageUrl) {
        context.addIssue({
          code: "custom",
          path: ["modelSource"],
          message: "Clear model fields when skipping the model step.",
        });
      }
      return;
    }

    if (value.modelSource === "preset") {
      if (
        !value.modelRef ||
        !(IMAGE_REFERENCE_MODEL_IDS as readonly string[]).includes(
          value.modelRef,
        )
      ) {
        context.addIssue({
          code: "custom",
          path: ["modelRef"],
          message: "Select a model or skip the model step.",
        });
      }
      if (!value.modelImageUrl) {
        context.addIssue({
          code: "custom",
          path: ["modelImageUrl"],
          message: "Select a model or skip the model step.",
        });
      }
    }

    if (value.modelSource === "upload") {
      if (!value.modelRef || !value.modelImageUrl) {
        context.addIssue({
          code: "custom",
          path: ["modelImageUrl"],
          message: "Upload a model photo or skip the model step.",
        });
      }
    }
  });

export type CreateImageReferenceGenerationInput = z.infer<
  typeof createImageReferenceGenerationInputSchema
>;

/** Client multipart shape before route upload-normalize. */
export const createImageReferenceGenerationActionInputSchema = z
  .object({
    referenceFile: modelUploadSchema,
    modelSource: z.enum(["none", "preset", "upload"]),
    modelRef: z.enum(IMAGE_REFERENCE_MODEL_IDS).optional(),
    modelFile: modelUploadSchema.optional(),
    projectName: projectNameSchema.default(IMAGE_REFERENCE_SESSION_TITLE),
    projectId: projectIdSchema.optional(),
    generationNote: studioGenerationNoteSchema,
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

export type CreateImageReferenceGenerationActionInput = z.infer<
  typeof createImageReferenceGenerationActionInputSchema
>;

export const listLibraryImageReferenceGenerationsSchema = z.object({
  limit: z.number().int().min(1).max(50).default(12),
  offset: z.number().int().min(0).default(0),
});
