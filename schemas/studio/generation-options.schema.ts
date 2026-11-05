import { z } from "zod";
import {
  STUDIO_BACKGROUND_PRESET_IDS,
  STUDIO_GENERATION_NOTE_MAX_LENGTH,
} from "@/features/studio-shell/generation-options";

export const studioGenerationNoteSchema = z
  .string()
  .trim()
  .max(STUDIO_GENERATION_NOTE_MAX_LENGTH)
  .optional();

export const studioBackgroundPresetSchema = z.enum(STUDIO_BACKGROUND_PRESET_IDS);

export const studioBackgroundPresetFieldSchema =
  studioBackgroundPresetSchema.optional();
