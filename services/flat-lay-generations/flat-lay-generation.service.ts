import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  attachFlatLayGenerationAssetsSchema,
  type AttachFlatLayGenerationAssetsInput,
} from "@/schemas/flat-lay/flat-lay-generation.schema";
import { listLibraryGenerationsSchema } from "@/schemas/generations/generation.schema";
import { getProjectById } from "@/services/projects";
import {
  getGenerationStoragePath,
  removeGenerationObjects,
} from "@/services/storage";
import type { FlatLayProductDetection } from "@/schemas/flat-lay/product-detection.schema";
import type {
  FlatLayGeneration,
  FlatLayGenerationErrorCode,
  FlatLayGenerationInsert,
} from "@/types/flat-lay-generation";

const FLAT_LAY_GENERATION_COLUMNS =
  "id, user_id, project_id, top_front_url, top_back_url, bottom_front_url, bottom_back_url, status, stage, output_url, error, error_code, product_category, product_type, recommended_presentation, detection_confidence, detection_json, created_at, updated_at, completed_at";

function nowIso() {
  return new Date().toISOString();
}

function hasRequiredAssets(generation: FlatLayGeneration) {
  return Boolean(generation.top_front_url);
}

export async function createFlatLayGeneration(
  userId: string,
  projectId?: string,
): Promise<FlatLayGeneration> {
  if (projectId) {
    const project = await getProjectById(projectId, userId);

    if (!project) {
      throw AppError.notFound("Project not found.");
    }

    if (project.tool !== "flat_lay") {
      throw AppError.validation("This project is not a Flat Lay project.");
    }
  }

  const supabase = createAdminSupabaseClient();
  const payload: FlatLayGenerationInsert = {
    user_id: userId,
    project_id: projectId ?? null,
    status: "pending",
    stage: "preparing",
  };

  const { data, error } = await supabase
    .from("flat_lay_generations")
    .insert(payload)
    .select(FLAT_LAY_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "flatLayGenerationService.createFlatLayGeneration");
    throw new AppError("Unable to start generation.", "INTERNAL", 500);
  }

  return data;
}

export async function listCompletedFlatLayGenerationsForUser(
  userId: string,
  options: { limit?: number; offset?: number } = {},
): Promise<FlatLayGeneration[]> {
  const { limit, offset } = listLibraryGenerationsSchema.parse(options);
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("flat_lay_generations")
    .select(FLAT_LAY_GENERATION_COLUMNS)
    .eq("user_id", userId)
    .eq("status", "completed")
    .not("output_url", "is", null)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    logServerError(
      error,
      "flatLayGenerationService.listCompletedFlatLayGenerationsForUser",
    );
    throw new AppError("Unable to load your library.", "INTERNAL", 500);
  }

  return data ?? [];
}

export async function getFlatLayGenerationById(
  generationId: string,
  userId?: string,
): Promise<FlatLayGeneration | null> {
  const supabase = createAdminSupabaseClient();

  let query = supabase
    .from("flat_lay_generations")
    .select(FLAT_LAY_GENERATION_COLUMNS)
    .eq("id", generationId);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    logServerError(error, "flatLayGenerationService.getFlatLayGenerationById");
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  return data;
}

export async function attachFlatLayGenerationAssets(
  generationId: string,
  input: AttachFlatLayGenerationAssetsInput,
  userId?: string,
): Promise<FlatLayGeneration> {
  const parsed = attachFlatLayGenerationAssetsSchema.parse(input);
  const existing = await getFlatLayGenerationById(generationId, userId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("flat_lay_generations")
    .update({
      top_front_url: parsed.topFrontUrl,
      top_back_url: parsed.topBackUrl ?? null,
      bottom_front_url: parsed.bottomFrontUrl ?? null,
      bottom_back_url: parsed.bottomBackUrl ?? null,
      error: null,
      error_code: null,
      updated_at: nowIso(),
    })
    .eq("id", generationId)
    .select(FLAT_LAY_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(
      error,
      "flatLayGenerationService.attachFlatLayGenerationAssets",
    );
    throw new AppError("Unable to attach generation assets.", "INTERNAL", 500);
  }

  return data;
}

export async function markFlatLayGenerationDetecting(
  generationId: string,
): Promise<FlatLayGeneration> {
  const existing = await getFlatLayGenerationById(generationId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  if (!hasRequiredAssets(existing)) {
    throw AppError.validation("A product image is required.");
  }

  return updateGeneration(generationId, {
    status: "processing",
    stage: "detecting",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

export async function saveFlatLayGenerationDetection(
  generationId: string,
  detection: FlatLayProductDetection,
): Promise<FlatLayGeneration> {
  return updateGeneration(generationId, {
    status: "processing",
    stage: "detecting",
    product_category: detection.category,
    product_type: detection.productType,
    recommended_presentation: detection.recommendedPresentation,
    detection_confidence: detection.confidence,
    detection_json: { ...detection },
    error: null,
    error_code: null,
    completed_at: null,
  });
}

export async function markFlatLayGenerationGenerating(
  generationId: string,
): Promise<FlatLayGeneration> {
  const existing = await getFlatLayGenerationById(generationId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  if (!hasRequiredAssets(existing)) {
    throw AppError.validation("A product image is required.");
  }

  return updateGeneration(generationId, {
    status: "processing",
    stage: "generating",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

export async function markFlatLayGenerationSaving(
  generationId: string,
): Promise<FlatLayGeneration> {
  return updateGeneration(generationId, {
    status: "processing",
    stage: "saving",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

export async function markFlatLayGenerationCompleted(
  generationId: string,
  outputUrl: string,
): Promise<FlatLayGeneration> {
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

export async function markFlatLayGenerationFailed(
  generationId: string,
  errorMessage: string,
  errorCode: FlatLayGenerationErrorCode,
  outputUrl?: string | null,
): Promise<FlatLayGeneration> {
  const timestamp = nowIso();

  return updateGeneration(generationId, {
    status: "failed",
    error: errorMessage,
    error_code: errorCode,
    ...(outputUrl !== undefined ? { output_url: outputUrl } : {}),
    completed_at: timestamp,
  });
}

export async function retryFlatLayGeneration(
  userId: string,
  generationId: string,
): Promise<FlatLayGeneration> {
  const existing = await getFlatLayGenerationById(generationId, userId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  if (existing.status !== "failed") {
    throw AppError.validation("Only failed generations can be retried.");
  }

  if (existing.error_code === "upload") {
    throw AppError.validation("Upload the product photo again.");
  }

  if (existing.error_code === "save" && existing.output_url) {
    return markFlatLayGenerationCompleted(existing.id, existing.output_url);
  }

  // Re-run detection from scratch so a prior wrong category cannot stick.
  return updateGeneration(generationId, {
    status: "processing",
    stage: "detecting",
    error: null,
    error_code: null,
    product_category: null,
    product_type: null,
    recommended_presentation: null,
    detection_confidence: null,
    detection_json: null,
    completed_at: null,
  });
}

function collectStoredPaths(generation: FlatLayGeneration) {
  const urls = [
    generation.output_url,
    generation.top_front_url,
    generation.top_back_url,
    generation.bottom_front_url,
    generation.bottom_back_url,
  ];

  return urls.flatMap((url) => {
    if (!url) {
      return [];
    }

    const path = getGenerationStoragePath(url);
    return path ? [path] : [];
  });
}

export async function deleteFlatLayGeneration(
  userId: string,
  generationId: string,
): Promise<void> {
  const existing = await getFlatLayGenerationById(generationId, userId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  await removeGenerationObjects(collectStoredPaths(existing));

  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("flat_lay_generations")
    .delete()
    .eq("id", generationId)
    .eq("user_id", userId);

  if (error) {
    logServerError(error, "flatLayGenerationService.deleteFlatLayGeneration");
    throw new AppError("Unable to delete generation.", "INTERNAL", 500);
  }
}

async function updateGeneration(
  generationId: string,
  update: FlatLayGenerationUpdatePayload,
): Promise<FlatLayGeneration> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("flat_lay_generations")
    .update({
      ...update,
      updated_at: nowIso(),
    })
    .eq("id", generationId)
    .select(FLAT_LAY_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "flatLayGenerationService.updateGeneration");
    throw new AppError("Unable to update generation.", "INTERNAL", 500);
  }

  return data;
}

type FlatLayGenerationUpdatePayload = {
  status?: FlatLayGeneration["status"];
  stage?: FlatLayGeneration["stage"];
  output_url?: string | null;
  error?: string | null;
  error_code?: FlatLayGenerationErrorCode | null;
  product_category?: string | null;
  product_type?: string | null;
  recommended_presentation?: string | null;
  detection_confidence?: number | null;
  detection_json?: Record<string, unknown> | null;
  completed_at?: string | null;
};
