import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  attachOnModelGenerationAssetsSchema,
  type AttachOnModelGenerationAssetsInput,
} from "@/schemas/on-model/on-model-generation.schema";
import { listLibraryGenerationsSchema } from "@/schemas/generations/generation.schema";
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
  "id, user_id, project_id, model_ref, model_source, model_image_url, top_front_url, top_back_url, bottom_front_url, bottom_back_url, status, stage, output_url, error, error_code, created_at, updated_at, completed_at";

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

  const supabase = createAdminSupabaseClient();
  const payload: OnModelGenerationInsert = {
    user_id: userId,
    project_id: projectId ?? null,
    status: "pending",
    stage: "preparing",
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

export async function markOnModelGenerationCompleted(
  generationId: string,
  outputUrl: string,
): Promise<OnModelGeneration> {
  return updateGeneration(generationId, {
    status: "completed",
    stage: "saving",
    output_url: outputUrl,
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
): Promise<OnModelGeneration> {
  return updateGeneration(generationId, {
    status: "failed",
    error: errorMessage,
    error_code: errorCode,
    ...(outputUrl !== undefined ? { output_url: outputUrl } : {}),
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

  if (existing.error_code === "save" && existing.output_url) {
    return markOnModelGenerationCompleted(existing.id, existing.output_url);
  }

  return updateGeneration(generationId, {
    status: "processing",
    stage: "generating",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

function collectStoredPaths(generation: OnModelGeneration) {
  const urls = [
    generation.output_url,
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
