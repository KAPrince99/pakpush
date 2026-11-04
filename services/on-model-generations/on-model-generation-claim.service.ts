import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  ON_MODEL_PROVIDER_BUSY_RETRY_SECONDS,
  OnModelProviderBusyError,
} from "@/lib/ai/image-generation/on-model-retry";
import {
  ON_MODEL_MAX_ACTIVE_PER_USER,
  ON_MODEL_MAX_CONCURRENT_CALLS,
  canStartOnModelGeneration,
  onModelCallsNeeded,
} from "@/services/on-model-generations/limits";
import { ON_MODEL_QUEUE_CLAIM_STALE_MS } from "@/services/on-model-generations/queue";
import { ON_MODEL_GENERATION_COLUMNS, nowIso } from "@/services/on-model-generations/on-model-generation-shared";
import { getOnModelGenerationById } from "@/services/on-model-generations/on-model-generation-read.service";
import {
  assertOnModelGenerationHasAssets,
  updateOnModelGeneration,
} from "@/services/on-model-generations/on-model-generation-write.service";
import type { OnModelGeneration } from "@/types/on-model-generation";

let warnedAboutClaimFunction = false;

function isCapacityError(error: { message?: string; details?: string }) {
  const message = `${error.message ?? ""} ${error.details ?? ""}`;

  return (
    message.includes("on_model_at_capacity") ||
    message.includes("on_model_user_busy")
  );
}

function isMissingClaimFunction(error: { code?: string; message?: string }) {
  return (
    error.code === "PGRST202" ||
    (error.message ?? "").includes("Could not find the function")
  );
}

async function assertGenerationCapacity(
  generation: OnModelGeneration,
  staleBefore: string,
) {
  const supabase = createAdminSupabaseClient();
  const [{ count, error: countError }, { data, error: listError }] =
    await Promise.all([
      supabase
        .from("on_model_generations")
        .select("id", { count: "exact", head: true })
        .eq("user_id", generation.user_id)
        .eq("status", "processing")
        .neq("id", generation.id)
        .lt("created_at", generation.created_at),
      supabase
        .from("on_model_generations")
        .select("output_url, output_back_url, output_choice")
        .eq("status", "processing")
        .eq("stage", "generating")
        .gte("updated_at", staleBefore)
        .neq("id", generation.id),
    ]);

  if (countError || listError) {
    logServerError(
      countError ?? listError,
      "onModelGenerationService.assertGenerationCapacity",
    );
    throw new AppError("Unable to update generation.", "INTERNAL", 500);
  }

  const inFlightCalls = (data ?? []).reduce(
    (total, row) => total + onModelCallsNeeded(row),
    0,
  );

  if (
    !canStartOnModelGeneration({
      olderActiveCount: count ?? 0,
      inFlightCalls,
      callsNeeded: onModelCallsNeeded(generation),
    })
  ) {
    throw new OnModelProviderBusyError(ON_MODEL_PROVIDER_BUSY_RETRY_SECONDS);
  }
}

async function claimWithCapacity(
  generationId: string,
  staleBefore: string,
  existing: OnModelGeneration,
) {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .rpc("claim_on_model_generation", {
      p_generation_id: generationId,
      p_stale_before: staleBefore,
      p_max_calls: ON_MODEL_MAX_CONCURRENT_CALLS,
      p_max_per_user: ON_MODEL_MAX_ACTIVE_PER_USER,
    })
    .maybeSingle();

  if (!error) {
    return data;
  }

  if (isCapacityError(error)) {
    throw new OnModelProviderBusyError(ON_MODEL_PROVIDER_BUSY_RETRY_SECONDS);
  }

  if (!isMissingClaimFunction(error)) {
    logServerError(error, "onModelGenerationService.claimOnModelGeneration");
    throw new AppError("Unable to update generation.", "INTERNAL", 500);
  }

  if (!warnedAboutClaimFunction) {
    warnedAboutClaimFunction = true;
    logServerError(
      error,
      "onModelGenerationService.claimOnModelGeneration.fallback",
    );
  }
  await assertGenerationCapacity(existing, staleBefore);

  const { data: claimed, error: updateError } = await supabase
    .from("on_model_generations")
    .update({
      status: "processing",
      stage: "generating",
      error: null,
      error_code: null,
      completed_at: null,
      updated_at: nowIso(),
    })
    .eq("id", generationId)
    .in("status", ["pending", "processing"])
    .or(`stage.neq.generating,updated_at.lt."${staleBefore}"`)
    .select(ON_MODEL_GENERATION_COLUMNS)
    .maybeSingle();

  if (updateError) {
    logServerError(updateError, "onModelGenerationService.claimOnModelGeneration");
    throw new AppError("Unable to update generation.", "INTERNAL", 500);
  }

  return claimed;
}

export async function claimOnModelGeneration(
  generationId: string,
): Promise<OnModelGeneration> {
  const existing = await getOnModelGenerationById(generationId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  assertOnModelGenerationHasAssets(existing);

  const staleBefore = new Date(
    Date.now() - ON_MODEL_QUEUE_CLAIM_STALE_MS,
  ).toISOString();
  const claimed = await claimWithCapacity(generationId, staleBefore, existing);

  if (claimed) {
    return claimed;
  }

  throw AppError.conflict("Generation is already running.");
}

export async function releaseOnModelGenerationClaim(generationId: string) {
  return updateOnModelGeneration(generationId, {
    status: "processing",
    stage: "preparing",
    error: null,
    error_code: null,
    completed_at: null,
  });
}
