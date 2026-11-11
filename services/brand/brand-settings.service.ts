import "server-only";

import type { BrandSettings } from "@/features/brand/types";
import {
  isOnModelBackgroundSceneId,
  type OnModelBackgroundSceneId,
} from "@/features/on-model/background-scenes";
import type { StudioBackgroundPreset } from "@/features/studio-shell/generation-options";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  upsertBrandSettingsInputSchema,
  type UpsertBrandSettingsInput,
} from "@/schemas/brand/brand-settings.schema";
import type { UserBrandSettings } from "@/types/brand-settings";

const BRAND_SETTINGS_COLUMNS =
  "user_id, background_preset, on_model_background_scene_id, model_id, created_at, updated_at";

const EMPTY_BRAND_SETTINGS: BrandSettings = {
  backgroundPreset: null,
  onModelBackgroundSceneId: null,
  modelId: null,
  updatedAt: null,
};

function toBrandSettings(
  row: UserBrandSettings | null | undefined,
): BrandSettings {
  if (!row) {
    return EMPTY_BRAND_SETTINGS;
  }

  return {
    backgroundPreset: row.background_preset as StudioBackgroundPreset | null,
    onModelBackgroundSceneId: isOnModelBackgroundSceneId(
      row.on_model_background_scene_id,
    )
      ? row.on_model_background_scene_id
      : null,
    modelId: row.model_id,
    updatedAt: row.updated_at,
  };
}

export async function getBrandSettingsForUser(
  userId: string,
): Promise<BrandSettings> {
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("user_brand_settings")
    .select(BRAND_SETTINGS_COLUMNS)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    logServerError(error, "brandSettingsService.getBrandSettingsForUser");
    throw new AppError("Unable to load brand settings.", "INTERNAL", 500);
  }

  return toBrandSettings(data);
}

export async function upsertBrandSettingsForUser(
  userId: string,
  input: UpsertBrandSettingsInput,
): Promise<BrandSettings> {
  const parsed = upsertBrandSettingsInputSchema.parse(input);
  const supabase = createAdminSupabaseClient();
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("user_brand_settings")
    .upsert(
      {
        user_id: userId,
        background_preset: parsed.backgroundPreset,
        on_model_background_scene_id: parsed.onModelBackgroundSceneId,
        model_id: parsed.modelId,
        updated_at: now,
      },
      { onConflict: "user_id" },
    )
    .select(BRAND_SETTINGS_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "brandSettingsService.upsertBrandSettingsForUser");
    throw new AppError("Unable to save brand settings.", "INTERNAL", 500);
  }

  return toBrandSettings(data);
}

export type { OnModelBackgroundSceneId };
