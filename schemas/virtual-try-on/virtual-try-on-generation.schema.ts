import { z } from "zod";
import { CUSTOM_PRODUCT_REF } from "@/features/products/catalog";
import {
  VIRTUAL_TRY_ON_GENERATION_ERROR_CODES,
  VIRTUAL_TRY_ON_GENERATION_STAGES,
  VIRTUAL_TRY_ON_MODEL_IDS,
  VIRTUAL_TRY_ON_PRODUCT_IDS,
  VIRTUAL_TRY_ON_PRODUCT_SOURCES,
  VIRTUAL_TRY_ON_SESSION_TITLE,
} from "@/features/virtual-try-on/constants";
import { GENERATION_STATUSES, MODEL_SOURCES } from "@/features/generations/constants";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import {
  projectIdSchema,
  projectNameSchema,
} from "@/schemas/projects/project.schema";
import { studioGenerationNoteSchema } from "@/schemas/studio/generation-options.schema";

export const virtualTryOnGenerationIdSchema = z.string().uuid();

// Preset portraits and packshots are site-relative (`/models/Amani.png`).
const assetUrl = z.string().min(1);

type ModelAndProductFields = {
  modelSource: "preset" | "upload";
  modelRef?: string;
  productSource: "preset" | "upload";
  productRef?: string;
};

function refineModelAndProduct(
  value: ModelAndProductFields,
  context: z.RefinementCtx,
) {
  if (
    value.modelSource === "preset" &&
    (!value.modelRef ||
      !(VIRTUAL_TRY_ON_MODEL_IDS as readonly string[]).includes(value.modelRef))
  ) {
    context.addIssue({
      code: "custom",
      path: ["modelRef"],
      message: "Select a model.",
    });
  }

  if (
    value.productSource === "preset" &&
    (!value.productRef ||
      !(VIRTUAL_TRY_ON_PRODUCT_IDS as readonly string[]).includes(
        value.productRef,
      ))
  ) {
    context.addIssue({
      code: "custom",
      path: ["productRef"],
      message: "Select glasses.",
    });
  }

  if (
    value.productSource === "upload" &&
    value.productRef !== undefined &&
    value.productRef !== CUSTOM_PRODUCT_REF
  ) {
    context.addIssue({
      code: "custom",
      path: ["productRef"],
      message: "Uploaded glasses use the custom product ref.",
    });
  }
}

export const attachVirtualTryOnGenerationAssetsSchema = z.object({
  modelSource: z.enum(MODEL_SOURCES),
  modelRef: z.string().min(1),
  modelImageUrl: assetUrl,
  productSource: z.enum(VIRTUAL_TRY_ON_PRODUCT_SOURCES),
  productRef: z.string().min(1),
  productImageUrl: assetUrl,
  clothingImageUrl: z.string().url().optional(),
});

export type AttachVirtualTryOnGenerationAssetsInput = z.infer<
  typeof attachVirtualTryOnGenerationAssetsSchema
>;

export const setVirtualTryOnGenerationStageSchema = z.object({
  status: z.enum(GENERATION_STATUSES),
  stage: z.enum(VIRTUAL_TRY_ON_GENERATION_STAGES),
});

export const markVirtualTryOnGenerationFailedSchema = z.object({
  generationId: virtualTryOnGenerationIdSchema,
  error: z.string().min(1),
  errorCode: z.enum(VIRTUAL_TRY_ON_GENERATION_ERROR_CODES),
});

/**
 * Create from resolved model/glasses/clothing URLs (route uploads files first).
 */
export const createVirtualTryOnGenerationInputSchema = z
  .object({
    modelSource: z.enum(MODEL_SOURCES),
    modelRef: z.string().min(1),
    modelImageUrl: assetUrl,
    productSource: z.enum(VIRTUAL_TRY_ON_PRODUCT_SOURCES),
    productRef: z.string().min(1),
    productImageUrl: assetUrl,
    clothingImageUrl: z.string().url().optional(),
    projectName: projectNameSchema.default(VIRTUAL_TRY_ON_SESSION_TITLE),
    projectId: projectIdSchema.optional(),
    generationNote: studioGenerationNoteSchema,
  })
  .superRefine((value, context) => {
    refineModelAndProduct(value, context);

    if (value.productSource === "upload") {
      const isUrl = z.string().url().safeParse(value.productImageUrl).success;
      if (!isUrl) {
        context.addIssue({
          code: "custom",
          path: ["productImageUrl"],
          message: "Upload a glasses photo.",
        });
      }
    }
  });

export type CreateVirtualTryOnGenerationInput = z.infer<
  typeof createVirtualTryOnGenerationInputSchema
>;

/** Client multipart shape before route upload-normalize. */
export const createVirtualTryOnGenerationActionInputSchema = z
  .object({
    modelSource: z.enum(MODEL_SOURCES),
    modelRef: z.enum(VIRTUAL_TRY_ON_MODEL_IDS).optional(),
    modelFile: modelUploadSchema.optional(),
    productSource: z.enum(VIRTUAL_TRY_ON_PRODUCT_SOURCES),
    productRef: z.enum(VIRTUAL_TRY_ON_PRODUCT_IDS).optional(),
    productFile: modelUploadSchema.optional(),
    clothingFile: modelUploadSchema.optional(),
    projectName: projectNameSchema.default(VIRTUAL_TRY_ON_SESSION_TITLE),
    projectId: projectIdSchema.optional(),
    generationNote: studioGenerationNoteSchema,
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

    if (value.productSource === "preset" && !value.productRef) {
      context.addIssue({
        code: "custom",
        path: ["productRef"],
        message: "Select glasses.",
      });
    }

    if (value.productSource === "upload" && !value.productFile) {
      context.addIssue({
        code: "custom",
        path: ["productFile"],
        message: "Upload a glasses photo.",
      });
    }
  });

export type CreateVirtualTryOnGenerationActionInput = z.infer<
  typeof createVirtualTryOnGenerationActionInputSchema
>;

export const listLibraryVirtualTryOnGenerationsSchema = z.object({
  limit: z.number().int().min(1).max(50).default(12),
  offset: z.number().int().min(0).default(0),
});
