import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  attachOnModelGenerationAssetsSchema,
  type AttachOnModelGenerationAssetsInput,
} from "@/schemas/on-model/on-model-generation.schema";
import { listLibraryGenerationsSchema } from "@/schemas/generations/generation.schema";
import { isOnModelGenerationReady } from "@/features/on-model/generation-plan";
import {
  ON_MODEL_ACTIVE_GENERATION_MESSAGE,
  ON_MODEL_MAX_ACTIVE_PER_USER,
  ON_MODEL_MAX_CONCURRENT_CALLS,
  canStartOnModelGeneration,
  onModelCallsNeeded,
} from "@/features/on-model/limits";
import { ON_MODEL_QUEUE_CLAIM_STALE_MS } from "@/features/on-model/queue";
import {
  ON_MODEL_PROVIDER_BUSY_RETRY_SECONDS,
  OnModelProviderBusyError,
} from "@/lib/ai/image-generation/on-model-retry";
import { getProjectById } from "@/services/projects";
import {
  getGenerationStoragePath,
  removeGenerationObjects,
} from "@/services/storage";
import type {
  OnModelGeneration,
  OnModelGenerationErrorCode,
  OnModelGenerationInsert,
} from "@/types/on-model-generation";

const ON_MODEL_GENERATION_COLUMNS =
  "id, user_id, project_id, model_ref, model_source, model_image_url, top_front_url, top_back_url, bottom_front_url, bottom_back_url, status, stage, output_url, output_back_url, output_choice, error, error_code, created_at, updated_at, completed_at";

function nowIso() {
  return new Date().toISOString();
}

function hasRequiredAssets(generation: OnModelGeneration) {
  return Boolean(
    generation.model_image_url &&
      generation.top_front_url &&
      generation.bottom_front_url,
  );
}

export async function createOnModelGeneration(
  userId: string,
  projectId?: string,
  outputChoice: OnModelGeneration["output_choice"] = "front",
): Promise<OnModelGeneration> {
  if (projectId) {
    const project = await getProjectById(projectId, userId);

    if (!project) {
      throw AppError.notFound("Project not found.");
    }

    if (project.tool !== "on_model") {
      throw AppError.validation("This project is not an On-Model project.");
    }
  }

  await assertUserCanStartOnModelGeneration(userId);

  const supabase = createAdminSupabaseClient();
  const payload: OnModelGenerationInsert = {
    user_id: userId,
    project_id: projectId ?? null,
    status: "pending",
    stage: "preparing",
    output_choice: outputChoice,
  };

  const { data, error } = await supabase
    .from("on_model_generations")
    .insert(payload)
    .select(ON_MODEL_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "onModelGenerationService.createOnModelGeneration");
    throw new AppError("Unable to start generation.", "INTERNAL", 500);
  }

  return data;
}

export async function getProcessingOnModelGeneration(
  userId: string,
): Promise<OnModelGeneration | null> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("on_model_generations")
    .select(ON_MODEL_GENERATION_COLUMNS)
    .eq("user_id", userId)
    .eq("status", "processing")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    logServerError(
      error,
      "onModelGenerationService.getProcessingOnModelGeneration",
    );
    throw new AppError("Unable to start generation.", "INTERNAL", 500);
  }

  return data;
}

export async function getOnModelGenerationById(
  generationId: string,
  userId?: string,
): Promise<OnModelGeneration | null> {
  const supabase = createAdminSupabaseClient();

  let query = supabase
    .from("on_model_generations")
    .select(ON_MODEL_GENERATION_COLUMNS)
    .eq("id", generationId);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    logServerError(error, "onModelGenerationService.getOnModelGenerationById");
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  return data;
}

export async function listCompletedOnModelGenerationsForUser(
  userId: string,
  options: { limit?: number; offset?: number } = {},
): Promise<OnModelGeneration[]> {
  const { limit, offset } = listLibraryGenerationsSchema.parse(options);
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("on_model_generations")
    .select(ON_MODEL_GENERATION_COLUMNS)
    .eq("user_id", userId)
    .eq("status", "completed")
    .not("output_url", "is", null)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    logServerError(
      error,
      "onModelGenerationService.listCompletedOnModelGenerationsForUser",
    );
    throw new AppError("Unable to load your library.", "INTERNAL", 500);
  }

  return data ?? [];
}

export async function attachOnModelGenerationAssets(
  generationId: string,
  input: AttachOnModelGenerationAssetsInput,
  userId?: string,
): Promise<OnModelGeneration> {
  const parsed = attachOnModelGenerationAssetsSchema.parse(input);
  const existing = await getOnModelGenerationById(generationId, userId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("on_model_generations")
    .update({
      model_source: parsed.modelSource,
      model_ref: parsed.modelRef,
      model_image_url: parsed.modelImageUrl,
      top_front_url: parsed.topFrontUrl,
      top_back_url: parsed.topBackUrl ?? null,
      bottom_front_url: parsed.bottomFrontUrl,
      bottom_back_url: parsed.bottomBackUrl ?? null,
      error: null,
      error_code: null,
      updated_at: nowIso(),
    })
    .eq("id", generationId)
    .select(ON_MODEL_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "onModelGenerationService.attachOnModelGenerationAssets");
    throw new AppError("Unable to attach generation assets.", "INTERNAL", 500);
  }

  return data;
}

export async function markOnModelGenerationQueued(
  generationId: string,
): Promise<OnModelGeneration> {
  const existing = await getOnModelGenerationById(generationId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  if (!hasRequiredAssets(existing)) {
    throw AppError.validation(
      "A model, a top front, and a bottom front are required.",
    );
  }

  return updateGeneration(generationId, {
    status: "processing",
    stage: "preparing",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

export async function claimOnModelGeneration(
  generationId: string,
): Promise<OnModelGeneration> {
  const existing = await getOnModelGenerationById(generationId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  if (!hasRequiredAssets(existing)) {
    throw AppError.validation(
      "A model, a top front, and a bottom front are required.",
    );
  }

  const staleBefore = new Date(
    Date.now() - ON_MODEL_QUEUE_CLAIM_STALE_MS,
  ).toISOString();
  const claimed = await claimWithCapacity(generationId, staleBefore, existing);

  if (claimed) {
    return claimed;
  }

  throw AppError.conflict("Generation is already running.");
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

function isCapacityError(error: { message?: string; details?: string }) {
  const message = `${error.message ?? ""} ${error.details ?? ""}`;

  return (
    message.includes("on_model_at_capacity") ||
    message.includes("on_model_user_busy")
  );
}

let warnedAboutClaimFunction = false;

function isMissingClaimFunction(error: { code?: string; message?: string }) {
  return (
    error.code === "PGRST202" ||
    (error.message ?? "").includes("Could not find the function")
  );
}

async function assertUserCanStartOnModelGeneration(userId: string) {
  const supabase = createAdminSupabaseClient();
  const { count, error } = await supabase
    .from("on_model_generations")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("status", "processing");

  if (error) {
    logServerError(error, "onModelGenerationService.countActive");
    throw new AppError("Unable to start generation.", "INTERNAL", 500);
  }

  if ((count ?? 0) >= ON_MODEL_MAX_ACTIVE_PER_USER) {
    throw AppError.validation(ON_MODEL_ACTIVE_GENERATION_MESSAGE);
  }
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

export async function releaseOnModelGenerationClaim(generationId: string) {
  return updateGeneration(generationId, {
    status: "processing",
    stage: "preparing",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

export async function markOnModelGenerationGenerating(
  generationId: string,
): Promise<OnModelGeneration> {
  const existing = await getOnModelGenerationById(generationId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  if (!hasRequiredAssets(existing)) {
    throw AppError.validation(
      "A model, a top front, and a bottom front are required.",
    );
  }

  return updateGeneration(generationId, {
    status: "processing",
    stage: "generating",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

export async function markOnModelGenerationSaving(
  generationId: string,
): Promise<OnModelGeneration> {
  return updateGeneration(generationId, {
    status: "processing",
    stage: "saving",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

export async function saveOnModelGenerationOutputUrl(
  generationId: string,
  view: "front" | "back",
  outputUrl: string,
): Promise<OnModelGeneration> {
  return updateGeneration(generationId, {
    status: "processing",
    stage: "generating",
    error: null,
    error_code: null,
    completed_at: null,
    ...(view === "front"
      ? { output_url: outputUrl }
      : { output_back_url: outputUrl }),
  });
}

export async function markOnModelGenerationCompleted(
  generationId: string,
  outputUrl: string,
  outputBackUrl?: string | null,
): Promise<OnModelGeneration> {
  return updateGeneration(generationId, {
    status: "completed",
    stage: "saving",
    output_url: outputUrl,
    ...(outputBackUrl !== undefined ? { output_back_url: outputBackUrl } : {}),
    error: null,
    error_code: null,
    completed_at: nowIso(),
  });
}

export async function markOnModelGenerationFailed(
  generationId: string,
  errorMessage: string,
  errorCode: OnModelGenerationErrorCode,
  outputUrl?: string | null,
  outputBackUrl?: string | null,
): Promise<OnModelGeneration> {
  return updateGeneration(generationId, {
    status: "failed",
    error: errorMessage,
    error_code: errorCode,
    ...(outputUrl !== undefined ? { output_url: outputUrl } : {}),
    ...(outputBackUrl !== undefined ? { output_back_url: outputBackUrl } : {}),
    completed_at: nowIso(),
  });
}

export async function retryOnModelGeneration(
  userId: string,
  generationId: string,
): Promise<OnModelGeneration> {
  const existing = await getOnModelGenerationById(generationId, userId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  if (existing.status !== "failed") {
    throw AppError.validation("Only failed generations can be retried.");
  }

  if (existing.error_code === "upload") {
    throw AppError.validation("Upload the photos again.");
  }

  if (
    existing.error_code === "save" &&
    existing.output_url &&
    isOnModelGenerationReady(existing)
  ) {
    return markOnModelGenerationCompleted(
      existing.id,
      existing.output_url,
      existing.output_choice === "front_and_back"
        ? existing.output_back_url
        : undefined,
    );
  }

  await assertUserCanStartOnModelGeneration(userId);

  return updateGeneration(generationId, {
    status: "processing",
    stage: "preparing",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

function collectStoredPaths(generation: OnModelGeneration) {
  const urls = [
    generation.output_url,
    generation.output_back_url,
    generation.top_front_url,
    generation.top_back_url,
    generation.bottom_front_url,
    generation.bottom_back_url,
  ];

  if (generation.model_source === "upload") {
    urls.push(generation.model_image_url);
  }

  return urls.flatMap((url) => {
    if (!url) {
      return [];
    }

    const path = getGenerationStoragePath(url);
    return path ? [path] : [];
  });
}

export async function deleteOnModelGeneration(
  userId: string,
  generationId: string,
): Promise<void> {
  const existing = await getOnModelGenerationById(generationId, userId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  await removeGenerationObjects(collectStoredPaths(existing));

  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("on_model_generations")
    .delete()
    .eq("id", generationId)
    .eq("user_id", userId);

  if (error) {
    logServerError(error, "onModelGenerationService.deleteOnModelGeneration");
    throw new AppError("Unable to delete generation.", "INTERNAL", 500);
  }
}

async function updateGeneration(
  generationId: string,
  update: {
    status?: OnModelGeneration["status"];
    stage?: OnModelGeneration["stage"];
    output_url?: string | null;
    output_back_url?: string | null;
    error?: string | null;
    error_code?: OnModelGenerationErrorCode | null;
    completed_at?: string | null;
  },
): Promise<OnModelGeneration> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("on_model_generations")
    .update({
      ...update,
      updated_at: nowIso(),
    })
    .eq("id", generationId)
    .select(ON_MODEL_GENERATION_COLUMNS)
    .single();

  if (error || !data) {
    logServerError(error, "onModelGenerationService.updateGeneration");
    throw new AppError("Unable to update generation.", "INTERNAL", 500);
  }

  return data;
}
