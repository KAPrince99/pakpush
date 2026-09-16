import "server-only";

import { tightenBaseResume } from "@/lib/ai/apply-ai/tighten-base-resume";
import { AppError, logServerError } from "@/lib/errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  applyResumeSchema,
  type ApplyResume,
} from "@/schemas/apply-ai/profile.schema";
import type { Json } from "@/types/database";
import type {
  ApplyProfileDefaults,
  ApplyProfileInsert,
  ApplyProfileQueryResult,
  ApplyProfileRecord,
} from "@/types/apply-ai";

const PROFILE_COLUMNS = "id, user_id, content, created_at, updated_at";

export async function getApplyProfileForUser(
  userId: string,
  defaults: ApplyProfileDefaults,
): Promise<ApplyProfileQueryResult> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("apply_profiles")
    .select(PROFILE_COLUMNS)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    logServerError(error, "applyProfileService.getApplyProfileForUser");
    throw new AppError("Unable to load your resume.", "INTERNAL", 500);
  }

  if (!data) {
    return { resume: null, defaults };
  }

  const parsed = applyResumeSchema.safeParse((data as ApplyProfileRecord).content);

  return {
    resume: parsed.success ? tightenBaseResume(parsed.data) : null,
    defaults,
  };
}

export async function saveApplyProfileForUser(
  userId: string,
  resume: ApplyResume,
): Promise<ApplyResume> {
  const supabase = createAdminSupabaseClient();
  const timestamp = new Date().toISOString();
  const payload: ApplyProfileInsert = {
    user_id: userId,
    content: resume as Json,
    updated_at: timestamp,
  };

  const { data, error } = await supabase
    .from("apply_profiles")
    .upsert(payload, { onConflict: "user_id" })
    .select(PROFILE_COLUMNS)
    .single();

  if (error || !data) {
    logServerError(error, "applyProfileService.saveApplyProfileForUser");
    throw new AppError("Unable to save your resume.", "INTERNAL", 500);
  }

  return applyResumeSchema.parse((data as ApplyProfileRecord).content);
}
