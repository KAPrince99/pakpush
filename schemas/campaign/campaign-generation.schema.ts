import { z } from "zod";
import { GENERATION_STATUSES } from "@/features/generations/constants";
import { modelUploadSchema } from "@/schemas/models/model-upload.schema";
import { productUploadSchema } from "@/schemas/products/product-upload.schema";

export const campaignGenerationIdSchema = z.string().uuid();

export const CAMPAIGN_USER_PROMPT_MAX_LENGTH = 500;

export const campaignUserPromptSchema = z
  .string()
  .trim()
  .max(CAMPAIGN_USER_PROMPT_MAX_LENGTH)
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

export const createCampaignGenerationSchema = z.object({
  referenceImageUrl: z.string().url(),
  productRef: z.string().min(1),
  // Catalog packshots are often site-relative (`/product/...`), not absolute URLs.
  productImageUrl: z.string().min(1),
  productName: z.string().optional(),
  userPrompt: campaignUserPromptSchema,
});

export type CreateCampaignGenerationInput = z.infer<
  typeof createCampaignGenerationSchema
>;

const userPromptField = {
  userPrompt: campaignUserPromptSchema,
};

export const createCampaignGenerationActionInputSchema = z.union([
  z.object({
    referenceFile: modelUploadSchema,
    productSource: z.literal("preset"),
    productRef: z.string().min(1),
    ...userPromptField,
  }),
  z.object({
    referenceFile: modelUploadSchema,
    productSource: z.literal("upload"),
    productFile: productUploadSchema,
    ...userPromptField,
  }),
]);

export type CreateCampaignGenerationActionInput = z.infer<
  typeof createCampaignGenerationActionInputSchema
>;

export const updateCampaignGenerationStatusSchema = z.object({
  generationId: campaignGenerationIdSchema,
  status: z.enum(GENERATION_STATUSES),
  outputUrl: z.string().url().nullable().optional(),
  error: z.string().min(1).nullable().optional(),
});

export const listLibraryCampaignGenerationsSchema = z.object({
  limit: z.number().int().min(1).max(50).default(12),
  offset: z.number().int().min(0).default(0),
});
