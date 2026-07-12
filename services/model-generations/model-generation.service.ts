import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  getGenerationStoragePath,
  removeGenerationObjects,
} from "@/services/storage";
import type {
  ModelGeneration,
  ModelGenerationInsert,
} from "@/types/model-generation";

const MODEL_GENERATION_COLUMNS =
  "id, user_id, source_image_url, status, output_url, error, created_at, updated_at, completed_at";

function nowIso() {
  return new Date().toISOString();
}

export async function createModelGeneration(
  userId: string,
  input: { sourceImageUrl: string },
): Promise<ModelGeneration> {
  const supabase = createAdminSupabaseClient();

  const payload: ModelGenerationInsert = {
    user_id: userId,
    source_image_url: input.sourceImageUrl,
    status: "pending",
  };

  const { data, error } = await supabase
    .from("model_generations")
    .insert(payload)
    .select(MODEL_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "modelGenerationService.createModelGeneration");
    throw new AppError("Unable to start model generation.", "INTERNAL", 500);
  }

  return data;
}

export async function getModelGenerationById(
  generationId: string,
  userId?: string,
): Promise<ModelGeneration | null> {
  const supabase = createAdminSupabaseClient();

  let query = supabase
    .from("model_generations")
    .select(MODEL_GENERATION_COLUMNS)
    .eq("id", generationId);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    logServerError(error, "modelGenerationService.getModelGenerationById");
    throw new AppError("Unable to load model generation.", "INTERNAL", 500);
  }

  return data;
}

export async function listCompletedModelGenerationsForUser(
  userId: string,
  options: { limit: number },
): Promise<ModelGeneration[]> {
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("model_generations")
    .select(MODEL_GENERATION_COLUMNS)
    .eq("user_id", userId)
    .eq("status", "completed")
    .not("output_url", "is", null)
    .order("created_at", { ascending: false })
    .limit(options.limit);

  if (error) {
    logServerError(
      error,
      "modelGenerationService.listCompletedModelGenerationsForUser",
    );
    throw new AppError("Unable to load your library.", "INTERNAL", 500);
  }

  return data ?? [];
}

export async function deleteModelGeneration(
  userId: string,
  generationId: string,
): Promise<void> {
  const existing = await getModelGenerationById(generationId, userId);

  if (!existing) {
    throw AppError.notFound("Model generation not found.");
  }

  const storagePaths: string[] = [];

  if (existing.output_url) {
    const outputPath = getGenerationStoragePath(existing.output_url);
    if (outputPath) {
      storagePaths.push(outputPath);
    }
  }

  const sourcePath = getGenerationStoragePath(existing.source_image_url);
  if (sourcePath) {
    storagePaths.push(sourcePath);
  }

  await removeGenerationObjects(storagePaths);

  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("model_generations")
    .delete()
    .eq("id", generationId)
    .eq("user_id", userId);

  if (error) {
    logServerError(error, "modelGenerationService.deleteModelGeneration");
    throw new AppError("Unable to delete model generation.", "INTERNAL", 500);
  }
}

export async function markModelGenerationProcessing(
  generationId: string,
): Promise<ModelGeneration> {
  return updateModelGenerationStatus(generationId, {
    status: "processing",
    outputUrl: null,
    error: null,
  });
}

export async function markModelGenerationCompleted(
  generationId: string,
  outputUrl: string,
): Promise<ModelGeneration> {
  return updateModelGenerationStatus(generationId, {
    status: "completed",
    outputUrl,
    error: null,
  });
}

export async function markModelGenerationFailed(
  generationId: string,
  errorMessage: string,
): Promise<ModelGeneration> {
  return updateModelGenerationStatus(generationId, {
    status: "failed",
    outputUrl: null,
    error: errorMessage,
  });
}

async function updateModelGenerationStatus(
  generationId: string,
  update: {
    status: ModelGeneration["status"];
    outputUrl: string | null;
    error: string | null;
  },
): Promise<ModelGeneration> {
  const supabase = createAdminSupabaseClient();
  const timestamp = nowIso();
  const isTerminal =
    update.status === "completed" || update.status === "failed";

  const { data, error } = await supabase
    .from("model_generations")
    .update({
      status: update.status,
      output_url: update.outputUrl,
      error: update.error,
      updated_at: timestamp,
      completed_at: isTerminal ? timestamp : null,
    })
    .eq("id", generationId)
    .select(MODEL_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "modelGenerationService.updateModelGenerationStatus");
    throw new AppError("Unable to update model generation.", "INTERNAL", 500);
  }

  return data;
}
