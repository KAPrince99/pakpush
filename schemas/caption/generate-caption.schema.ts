import { z } from "zod";
import { BUFFER_CAPTION_MAX_LENGTH } from "@/lib/buffer/caption";
import { BUFFER_POST_IMAGE_LIMIT } from "@/lib/buffer/image-assets";
import { isPublicImageUrl } from "@/schemas/buffer/buffer.schema";

export const generateCaptionInputSchema = z.object({
  imageUrls: z
    .array(z.string().trim().min(1).refine(isPublicImageUrl, "Image must be a public HTTPS URL."))
    .min(1, "Select at least one image.")
    .max(BUFFER_POST_IMAGE_LIMIT),
  platform: z.string().trim().min(1).max(64).optional(),
  instructions: z.string().trim().max(500).optional(),
  existingCaption: z.string().max(BUFFER_CAPTION_MAX_LENGTH).optional(),
  selectedProducts: z.string().trim().max(200).optional(),
});

export type GenerateCaptionInput = z.infer<typeof generateCaptionInputSchema>;

export const generateCaptionResponseSchema = z.object({
  caption: z.string().trim().min(1).max(BUFFER_CAPTION_MAX_LENGTH),
});

export type GenerateCaptionResponse = z.infer<
  typeof generateCaptionResponseSchema
>;
