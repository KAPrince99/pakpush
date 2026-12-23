import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import { listLibraryGenerationsSchema } from "@/schemas/generations/generation.schema";
import type { Actor } from "@/services/actors";
import { ON_MODEL_GENERATION_COLUMNS } from "@/services/on-model-generations/on-model-generation-shared";
import type { OnModelGeneration } from "@/types/on-model-generation";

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

export async function getOnModelGenerationForActor(
  actor: Actor,
  generationId: string,
): Promise<OnModelGeneration> {
  const generation = await getOnModelGenerationById(generationId, actor.userId);
  if (!generation) {
    throw AppError.notFound("Generation not found.");
  }
  return generation;
}

/** Completed On-Model rows whose front or back output URL is in the list. */
export async function getCompletedOnModelGenerationsByOutputUrls(
  userId: string,
  outputUrls: readonly string[],
): Promise<OnModelGeneration[]> {
  const urls = [...new Set(outputUrls.map((url) => url.trim()).filter(Boolean))];
  if (urls.length === 0) {
    return [];
  }

  const supabase = createAdminSupabaseClient();
  const [frontResult, backResult] = await Promise.all([
    supabase
      .from("on_model_generations")
      .select(ON_MODEL_GENERATION_COLUMNS)
      .eq("user_id", userId)
      .eq("status", "completed")
      .in("output_url", urls),
    supabase
      .from("on_model_generations")
      .select(ON_MODEL_GENERATION_COLUMNS)
      .eq("user_id", userId)
      .eq("status", "completed")
      .in("output_back_url", urls),
  ]);

  if (frontResult.error) {
    logServerError(
      frontResult.error,
      "onModelGenerationService.getCompletedOnModelGenerationsByOutputUrls.front",
    );
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  if (backResult.error) {
    logServerError(
      backResult.error,
      "onModelGenerationService.getCompletedOnModelGenerationsByOutputUrls.back",
    );
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  const byId = new Map<string, OnModelGeneration>();
  for (const row of [...(frontResult.data ?? []), ...(backResult.data ?? [])]) {
    byId.set(row.id, row);
  }

  return [...byId.values()];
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

export async function listCompletedOnModelGenerationsForProjectIds(
  userId: string,
  projectIds: string[],
): Promise<OnModelGeneration[]> {
  if (projectIds.length === 0) {
    return [];
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("on_model_generations")
    .select(ON_MODEL_GENERATION_COLUMNS)
    .eq("user_id", userId)
    .in("project_id", projectIds)
    .eq("status", "completed")
    .not("output_url", "is", null)
    .order("created_at", { ascending: false });

  if (error) {
    logServerError(
      error,
      "onModelGenerationService.listCompletedOnModelGenerationsForProjectIds",
    );
    throw new AppError("Unable to load your library.", "INTERNAL", 500);
  }

  return data ?? [];
}
