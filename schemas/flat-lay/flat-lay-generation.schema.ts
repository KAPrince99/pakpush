import { z } from "zod";
import {
  FLAT_LAY_GENERATION_ERROR_CODES,
  FLAT_LAY_GENERATION_STAGES,
  FLAT_LAY_MAX_PRODUCT_IMAGES,
  FLAT_LAY_MIN_PRODUCT_IMAGES,
  FLAT_LAY_OUTPUT_MODES,
  FLAT_LAY_SESSION_TITLE,
} from "@/features/flat-lay/constants";
import { GENERATION_STATUSES } from "@/features/generations/constants";
import { flatLayMultiProductDetectionSchema } from "@/schemas/flat-lay/product-detection.schema";
import {
  projectIdSchema,
  projectNameSchema,
} from "@/schemas/projects/project.schema";
import {
  studioBackgroundPresetFieldSchema,
  studioGenerationNoteSchema,
} from "@/schemas/studio/generation-options.schema";

export const flatLayGenerationIdSchema = z.string().uuid();

export const flatLayOutputModeSchema = z.enum(FLAT_LAY_OUTPUT_MODES);

export const flatLayBatchIdSchema = z.string().uuid();

const productImageUrlsSchema = z
  .array(z.string().url())
  .min(1)
  .max(FLAT_LAY_MAX_PRODUCT_IMAGES);

/**
 * Attach ordered product photo URLs.
 * - single: exactly 1 url
 * - combined: 2–4 urls
 * - separate sibling: exactly 1 url + batchId
 */
export const attachFlatLayGenerationAssetsSchema = z
  .object({
    productImageUrls: productImageUrlsSchema,
    outputMode: flatLayOutputModeSchema.default("single"),
    batchId: flatLayBatchIdSchema.nullable().optional(),
  })
  .superRefine((value, context) => {
    const count = value.productImageUrls.length;

    if (value.outputMode === "single" && count !== 1) {
      context.addIssue({
        code: "custom",
        path: ["productImageUrls"],
        message: "Single output needs exactly one product photo.",
      });
    }

    if (
      value.outputMode === "combined" &&
      count < FLAT_LAY_MIN_PRODUCT_IMAGES
    ) {
      context.addIssue({
        code: "custom",
        path: ["productImageUrls"],
        message: "Combined output needs at least two product photos.",
      });
    }

    if (value.outputMode === "separate" && count !== 1) {
      context.addIssue({
        code: "custom",
        path: ["productImageUrls"],
        message: "Each separate Flat Lay job needs exactly one product photo.",
      });
    }

    if (value.outputMode === "separate" && !value.batchId) {
      context.addIssue({
        code: "custom",
        path: ["batchId"],
        message: "Separate Flat Lay jobs need a batch id.",
      });
    }

    if (value.outputMode !== "separate" && value.batchId != null) {
      context.addIssue({
        code: "custom",
        path: ["batchId"],
        message: "Only separate Flat Lay jobs may set a batch id.",
      });
    }
  });

export type AttachFlatLayGenerationAssetsInput = z.infer<
  typeof attachFlatLayGenerationAssetsSchema
>;

export const setFlatLayGenerationStageSchema = z.object({
  status: z.enum(GENERATION_STATUSES),
  stage: z.enum(FLAT_LAY_GENERATION_STAGES),
});

export const markFlatLayGenerationFailedSchema = z.object({
  generationId: flatLayGenerationIdSchema,
  error: z.string().min(1),
  errorCode: z.enum(FLAT_LAY_GENERATION_ERROR_CODES),
});

/**
 * Create from ordered product image URLs (1–4).
 * One URL → single. Two or more → outputMode must be separate or combined.
 * batchId is optional for separate (server generates when omitted).
 * Route adapters upload files then pass URLs here.
 */
export const createFlatLayGenerationInputSchema = z
  .object({
    productImageUrls: productImageUrlsSchema,
    outputMode: flatLayOutputModeSchema.default("single"),
    batchId: flatLayBatchIdSchema.nullable().optional(),
    /** Optional pre-detect result; otherwise server detects for 2+ photos. */
    multiDetection: flatLayMultiProductDetectionSchema.optional(),
    projectName: projectNameSchema.default(FLAT_LAY_SESSION_TITLE),
    projectId: projectIdSchema.optional(),
    generationNote: studioGenerationNoteSchema,
    backgroundPreset: studioBackgroundPresetFieldSchema,
  })
  .superRefine((value, context) => {
    const count = value.productImageUrls.length;

    if (count === 1 && value.outputMode !== "single") {
      context.addIssue({
        code: "custom",
        path: ["outputMode"],
        message: "One product photo always uses single output.",
      });
    }

    if (count >= FLAT_LAY_MIN_PRODUCT_IMAGES && value.outputMode === "single") {
      context.addIssue({
        code: "custom",
        path: ["outputMode"],
        message: "Choose separate or combined when uploading multiple photos.",
      });
    }

    if (
      value.multiDetection &&
      value.multiDetection.products.length !== count
    ) {
      context.addIssue({
        code: "custom",
        path: ["multiDetection"],
        message: "Detection must match the number of product photos.",
      });
    }

    if (value.outputMode !== "separate" && value.batchId != null) {
      context.addIssue({
        code: "custom",
        path: ["batchId"],
        message: "Only separate Flat Lay jobs may set a batch id.",
      });
    }
  });

export type CreateFlatLayGenerationInput = z.infer<
  typeof createFlatLayGenerationInputSchema
>;

/** @deprecated Use createFlatLayGenerationInputSchema. */
export const createFlatLayGenerationActionInputSchema =
  createFlatLayGenerationInputSchema;

/** @deprecated Use CreateFlatLayGenerationInput. */
export type CreateFlatLayGenerationActionInput = CreateFlatLayGenerationInput;
