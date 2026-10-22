import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  attachOutfitGenerationAssetsSchema,
  listLibraryOutfitGenerationsSchema,
  type AttachOutfitGenerationAssetsInput,
} from "@/schemas/outfit/outfit-generation.schema";
import {
  getGenerationStoragePath,
  removeGenerationObjects,
} from "@/services/storage";
import type {
  OutfitGeneration,
  OutfitGenerationErrorCode,
  OutfitGenerationInsert,
} from "@/types/outfit-generation";

const OUTFIT_GENERATION_COLUMNS =
  "id, user_id, reference_image_url, model_ref, model_source, model_image_url, top_front_url, top_back_url, bottom_front_url, bottom_back_url, status, stage, output_url, error, error_code, created_at, updated_at, completed_at";

function nowIso() {
  return new Date().toISOString();
}

function hasRequiredAssets(generation: OutfitGeneration) {
  return Boolean(
    generation.reference_image_url &&
      (generation.top_front_url || generation.bottom_front_url),
  );
}

export async function createOutfitGeneration(
  userId: string,
): Promise<OutfitGeneration> {
  const supabase = createAdminSupabaseClient();
  const payload: OutfitGenerationInsert = {
    user_id: userId,
    status: "pending",
    stage: "preparing",
  };

  const { data, error } = await supabase
    .from("outfit_reference_generations")
    .insert(payload)
    .select(OUTFIT_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "outfitGenerationService.createOutfitGeneration");
    throw new AppError("Unable to start generation.", "INTERNAL", 500);
  }

  return data;
}

export async function getOutfitGenerationById(
  generationId: string,
  userId?: string,
): Promise<OutfitGeneration | null> {
  const supabase = createAdminSupabaseClient();

  let query = supabase
    .from("outfit_reference_generations")
    .select(OUTFIT_GENERATION_COLUMNS)
    .eq("id", generationId);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    logServerError(error, "outfitGenerationService.getOutfitGenerationById");
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  return data;
}

export async function listCompletedOutfitGenerationsForUser(
  userId: string,
  options: { limit?: number; offset?: number } = {},
): Promise<OutfitGeneration[]> {
  const { limit, offset } = listLibraryOutfitGenerationsSchema.parse(options);
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("outfit_reference_generations")
    .select(OUTFIT_GENERATION_COLUMNS)
    .eq("user_id", userId)
    .eq("status", "completed")
    .not("output_url", "is", null)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    logServerError(
      error,
      "outfitGenerationService.listCompletedOutfitGenerationsForUser",
    );
    throw new AppError("Unable to load your library.", "INTERNAL", 500);
  }

  return data ?? [];
}

export async function attachOutfitGenerationAssets(
  generationId: string,
  input: AttachOutfitGenerationAssetsInput,
  userId?: string,
): Promise<OutfitGeneration> {
  const parsed = attachOutfitGenerationAssetsSchema.parse(input);
  const existing = await getOutfitGenerationById(generationId, userId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("outfit_reference_generations")
    .update({
      reference_image_url: parsed.referenceImageUrl,
      model_source: parsed.modelSource ?? null,
      model_ref: parsed.modelRef ?? null,
      model_image_url: parsed.modelImageUrl ?? null,
      top_front_url: parsed.topFrontUrl ?? null,
      top_back_url: parsed.topBackUrl ?? null,
      bottom_front_url: parsed.bottomFrontUrl ?? null,
      bottom_back_url: parsed.bottomBackUrl ?? null,
      error: null,
      error_code: null,
      updated_at: nowIso(),
    })
    .eq("id", generationId)
    .select(OUTFIT_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(
      error,
      "outfitGenerationService.attachOutfitGenerationAssets",
    );
    throw new AppError("Unable to attach generation assets.", "INTERNAL", 500);
  }

  return data;
}

export async function markOutfitGenerationGenerating(
  generationId: string,
): Promise<OutfitGeneration> {
  const existing = await getOutfitGenerationById(generationId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  if (!hasRequiredAssets(existing)) {
    throw AppError.validation(
      "A reference photo and a confirmed top or bottom are required.",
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

export async function markOutfitGenerationSaving(
  generationId: string,
): Promise<OutfitGeneration> {
  return updateGeneration(generationId, {
    status: "processing",
    stage: "saving",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

export async function markOutfitGenerationCompleted(
  generationId: string,
  outputUrl: string,
): Promise<OutfitGeneration> {
  const timestamp = nowIso();

  return updateGeneration(generationId, {
    status: "completed",
    stage: "saving",
    output_url: outputUrl,
    error: null,
    error_code: null,
    completed_at: timestamp,
  });
}

export async function markOutfitGenerationFailed(
  generationId: string,
  errorMessage: string,
  errorCode: OutfitGenerationErrorCode,
  outputUrl?: string | null,
): Promise<OutfitGeneration> {
  const timestamp = nowIso();

  return updateGeneration(generationId, {
    status: "failed",
    error: errorMessage,
    error_code: errorCode,
    ...(outputUrl !== undefined ? { output_url: outputUrl } : {}),
    completed_at: timestamp,
  });
}

export async function retryOutfitGeneration(
  userId: string,
  generationId: string,
): Promise<OutfitGeneration> {
  const existing = await getOutfitGenerationById(generationId, userId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  if (existing.status !== "failed") {
    throw AppError.validation("Only failed generations can be retried.");
  }

  if (existing.error_code === "upload") {
    throw AppError.validation("Upload the photos again.");
  }

  if (existing.error_code === "save" && existing.output_url) {
    return markOutfitGenerationCompleted(existing.id, existing.output_url);
  }

  return updateGeneration(generationId, {
    status: "processing",
    stage: "generating",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

function collectStoredPaths(generation: OutfitGeneration) {
  const urls = [
    generation.output_url,
    generation.reference_image_url,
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

export async function deleteOutfitGeneration(
  userId: string,
  generationId: string,
): Promise<void> {
  const existing = await getOutfitGenerationById(generationId, userId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  await removeGenerationObjects(collectStoredPaths(existing));

  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("outfit_reference_generations")
    .delete()
    .eq("id", generationId)
    .eq("user_id", userId);

  if (error) {
    logServerError(error, "outfitGenerationService.deleteOutfitGeneration");
    throw new AppError("Unable to delete generation.", "INTERNAL", 500);
  }
}

async function updateGeneration(
  generationId: string,
  update: OutfitGenerationUpdatePayload,
): Promise<OutfitGeneration> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("outfit_reference_generations")
    .update({
      ...update,
      updated_at: nowIso(),
    })
    .eq("id", generationId)
    .select(OUTFIT_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "outfitGenerationService.updateGeneration");
    throw new AppError("Unable to update generation.", "INTERNAL", 500);
  }

  return data;
}

type OutfitGenerationUpdatePayload = {
  status?: OutfitGeneration["status"];
  stage?: OutfitGeneration["stage"];
  output_url?: string | null;
  error?: string | null;
  error_code?: OutfitGenerationErrorCode | null;
  completed_at?: string | null;
};
