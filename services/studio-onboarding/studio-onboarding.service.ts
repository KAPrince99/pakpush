import "server-only";

import { AppError, logServerError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  resetStudioOnboardingInputSchema,
  upsertStudioOnboardingInputSchema,
  type ResetStudioOnboardingInput,
  type UpsertStudioOnboardingInput,
} from "@/schemas/studio/studio-onboarding.schema";
import type {
  StudioOnboardingKey,
  StudioOnboardingRow,
  StudioOnboardingState,
  StudioOnboardingStatus,
} from "@/types/studio-onboarding";

const STUDIO_ONBOARDING_COLUMNS =
  "user_id, studio_key, status, completed_at, created_at, updated_at";

function emptyState(studioKey: StudioOnboardingKey): StudioOnboardingState {
  return {
    studioKey,
    status: "not_started",
    completedAt: null,
    updatedAt: null,
  };
}

function toStatus(value: string): StudioOnboardingStatus {
  if (value === "skipped" || value === "completed" || value === "not_started") {
    return value;
  }

  return "not_started";
}

function toState(
  studioKey: StudioOnboardingKey,
  row: StudioOnboardingRow | null | undefined,
): StudioOnboardingState {
  if (!row) {
    return emptyState(studioKey);
  }

  return {
    studioKey,
    status: toStatus(row.status),
    completedAt: row.completed_at,
    updatedAt: row.updated_at,
  };
}

export async function getStudioOnboardingForUser(
  userId: string,
  studioKey: StudioOnboardingKey,
): Promise<StudioOnboardingState> {
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("studio_onboarding")
    .select(STUDIO_ONBOARDING_COLUMNS)
    .eq("user_id", userId)
    .eq("studio_key", studioKey)
    .maybeSingle();

  if (error) {
    logServerError(error, "studioOnboardingService.getStudioOnboardingForUser");
    throw new AppError("Unable to load studio onboarding.", "INTERNAL", 500);
  }

  return toState(studioKey, data as StudioOnboardingRow | null);
}

export async function upsertStudioOnboardingForUser(
  userId: string,
  input: UpsertStudioOnboardingInput,
): Promise<StudioOnboardingState> {
  const parsed = upsertStudioOnboardingInputSchema.parse(input);
  const supabase = createAdminSupabaseClient();
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("studio_onboarding")
    .upsert(
      {
        user_id: userId,
        studio_key: parsed.studioKey,
        status: parsed.status,
        completed_at: now,
        updated_at: now,
      },
      { onConflict: "user_id,studio_key" },
    )
    .select(STUDIO_ONBOARDING_COLUMNS)
    .single();

  if (error) {
    logServerError(
      error,
      "studioOnboardingService.upsertStudioOnboardingForUser",
    );
    throw new AppError("Unable to save studio onboarding.", "INTERNAL", 500);
  }

  return toState(parsed.studioKey, data as StudioOnboardingRow);
}

export async function resetStudioOnboardingForUser(
  userId: string,
  input: ResetStudioOnboardingInput,
): Promise<StudioOnboardingState> {
  const parsed = resetStudioOnboardingInputSchema.parse(input);
  const supabase = createAdminSupabaseClient();
  const now = new Date().toISOString();
  const status: StudioOnboardingStatus = "not_started";

  const { data, error } = await supabase
    .from("studio_onboarding")
    .upsert(
      {
        user_id: userId,
        studio_key: parsed.studioKey,
        status,
        completed_at: null,
        updated_at: now,
      },
      { onConflict: "user_id,studio_key" },
    )
    .select(STUDIO_ONBOARDING_COLUMNS)
    .single();

  if (error) {
    logServerError(
      error,
      "studioOnboardingService.resetStudioOnboardingForUser",
    );
    throw new AppError("Unable to reset studio onboarding.", "INTERNAL", 500);
  }

  return toState(parsed.studioKey, data as StudioOnboardingRow);
}
