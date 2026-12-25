import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  generationOwnedStoragePath,
  removeGenerationObjects,
} from "@/services/storage";
import type { CreateModelGenerationInput } from "@/schemas/model-generation/model-generation.schema";
import type {
  ModelGeneration,
  ModelGenerationInsert,
} from "@/types/model-generation";

const MODEL_GENERATION_COLUMNS =
  "id, user_id, source_image_url, source_image_urls, user_prompt, status, output_url, error, created_at, updated_at, completed_at";

const MODEL_GENERATION_LIST_COLUMNS =
  "id, user_id, source_image_url, status, output_url, error, created_at, updated_at, completed_at";

function nowIso() {
  return new Date().toISOString();
}

function isMissingColumnError(
  error: { message?: string },
  column: string,
) {
  const message = error.message?.toLowerCase() ?? "";
  return (
    message.includes(column.toLowerCase()) &&
    (message.includes("does not exist") || message.includes("schema cache"))
  );
}

function isMissingSourceUrlsColumnError(error: { message?: string }) {
  return isMissingColumnError(error, "source_image_urls");
}

function isMissingUserPromptColumnError(error: { message?: string }) {
  return isMissingColumnError(error, "user_prompt");
}

export function resolveModelGenerationSourceUrls(
  generation: Pick<ModelGeneration, "source_image_url" | "source_image_urls">,
): string[] {
  if (generation.source_image_urls && generation.source_image_urls.length > 0) {
    return generation.source_image_urls;
  }

  return [generation.source_image_url];
}

export async function createModelGeneration(
  userId: string,
  input: CreateModelGenerationInput,
): Promise<ModelGeneration> {
  const supabase = createAdminSupabaseClient();

  const payload: ModelGenerationInsert = {
    user_id: userId,
    source_image_url: input.sourceImageUrl,
    source_image_urls: input.sourceImageUrls,
    status: "pending",
    ...(input.userPrompt ? { user_prompt: input.userPrompt } : {}),
  };

  const { data, error } = await supabase
    .from("model_generations")
    .insert(payload)
    .select(MODEL_GENERATION_COLUMNS)
    .single();

  if (error) {
    if (
      (isMissingSourceUrlsColumnError(error) ||
        isMissingUserPromptColumnError(error)) &&
      !input.userPrompt
    ) {
      const fallback = await supabase
        .from("model_generations")
        .insert({
          user_id: userId,
          source_image_url: input.sourceImageUrl,
          status: "pending",
        })
        .select(MODEL_GENERATION_LIST_COLUMNS)
        .single();

      if (fallback.error) {
        logServerError(
          fallback.error,
          "modelGenerationService.createModelGeneration.fallback",
        );
        throw new AppError(
          "Unable to start model generation.",
          "INTERNAL",
          500,
        );
      }

      return {
        ...fallback.data,
        source_image_urls: [input.sourceImageUrl],
        user_prompt: null,
      };
    }

    if (isMissingUserPromptColumnError(error) && input.userPrompt) {
      throw AppError.validation(
        "Direction prompts require a database update. Run migration 009_model_generations_user_prompt.sql.",
      );
    }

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
    if (
      isMissingSourceUrlsColumnError(error) ||
      isMissingUserPromptColumnError(error)
    ) {
      return getModelGenerationByIdWithoutSourceUrls(generationId, userId);
    }

    logServerError(error, "modelGenerationService.getModelGenerationById");
    throw new AppError("Unable to load model generation.", "INTERNAL", 500);
  }

  return data;
}

async function getModelGenerationByIdWithoutSourceUrls(
  generationId: string,
  userId?: string,
): Promise<ModelGeneration | null> {
  const supabase = createAdminSupabaseClient();

  let query = supabase
    .from("model_generations")
    .select(MODEL_GENERATION_LIST_COLUMNS)
    .eq("id", generationId);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    logServerError(
      error,
      "modelGenerationService.getModelGenerationByIdWithoutSourceUrls",
    );
    throw new AppError("Unable to load model generation.", "INTERNAL", 500);
  }

  if (!data) {
    return null;
  }

  return {
    ...data,
    source_image_urls: [data.source_image_url],
    user_prompt: null,
  };
}

export async function listCompletedModelGenerationsForUser(
  userId: string,
  options: { limit: number; offset?: number },
): Promise<ModelGeneration[]> {
  const limit = options.limit;
  const offset = options.offset ?? 0;
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("model_generations")
    .select(MODEL_GENERATION_LIST_COLUMNS)
    .eq("user_id", userId)
    .eq("status", "completed")
    .not("output_url", "is", null)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    logServerError(
      error,
      "modelGenerationService.listCompletedModelGenerationsForUser",
    );
    throw new AppError("Unable to load your library.", "INTERNAL", 500);
  }

  return (data ?? []).map((row) => ({
    ...row,
    source_image_urls: null,
    user_prompt: null,
  }));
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
    const outputPath = generationOwnedStoragePath(existing.output_url);
    if (outputPath) {
      storagePaths.push(outputPath);
    }
  }

  for (const url of resolveModelGenerationSourceUrls(existing)) {
    const sourcePath = generationOwnedStoragePath(url);
    if (sourcePath) {
      storagePaths.push(sourcePath);
    }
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
    .select(MODEL_GENERATION_LIST_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "modelGenerationService.updateModelGenerationStatus");
    throw new AppError("Unable to update model generation.", "INTERNAL", 500);
  }

  return {
    ...data,
    source_image_urls: null,
    user_prompt: null,
  };
}
