import { z } from "zod";
import { IMAGE_REFERENCE_MODEL_IDS } from "@/features/image-reference/constants";
import { studioBackgroundPresetSchema } from "@/schemas/studio/generation-options.schema";

export const brandModelIdSchema = z.enum(IMAGE_REFERENCE_MODEL_IDS);

export const upsertBrandSettingsInputSchema = z.object({
  backgroundPreset: studioBackgroundPresetSchema.nullable(),
  modelId: brandModelIdSchema.nullable(),
});

export type UpsertBrandSettingsInput = z.infer<
  typeof upsertBrandSettingsInputSchema
>;
