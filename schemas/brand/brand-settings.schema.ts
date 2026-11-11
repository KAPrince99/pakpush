import { z } from "zod";
import { IMAGE_REFERENCE_MODEL_IDS } from "@/features/image-reference/constants";
import { ON_MODEL_BACKGROUND_SCENE_IDS } from "@/features/on-model/background-scenes";
import { studioBackgroundPresetSchema } from "@/schemas/studio/generation-options.schema";

export const brandModelIdSchema = z.enum(IMAGE_REFERENCE_MODEL_IDS);

export const onModelBackgroundSceneIdSchema = z.enum(
  ON_MODEL_BACKGROUND_SCENE_IDS,
);

export const upsertBrandSettingsInputSchema = z.object({
  backgroundPreset: studioBackgroundPresetSchema.nullable(),
  onModelBackgroundSceneId: onModelBackgroundSceneIdSchema.nullable(),
  modelId: brandModelIdSchema.nullable(),
});

export type UpsertBrandSettingsInput = z.infer<
  typeof upsertBrandSettingsInputSchema
>;
