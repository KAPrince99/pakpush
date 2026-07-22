import "server-only";

import { getProductById } from "@/features/products/catalog";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  createReferenceGenerationSchema,
  listLibraryReferenceGenerationsSchema,
  type CreateReferenceGenerationInput,
} from "@/schemas/reference/reference-generation.schema";
import {
  getGenerationStoragePath,
  removeGenerationObjects,
} from "@/services/storage";
import { resolvePresetModel } from "@/services/user-models";
import type {
  ReferenceGeneration,
  ReferenceGenerationInsert,
} from "@/types/reference-generation";

const REFERENCE_GENERATION_LIST_COLUMNS =
  "id, user_id, reference_image_url, product_ref, model_ref, model_source, model_image_url, user_prompt, status, output_url, error, created_at, updated_at, completed_at";

const REFERENCE_GENERATION_COLUMNS =
  "id, user_id, reference_image_url, product_ref, model_ref, model_source, model_image_url, user_prompt, status, output_url, error, created_at, updated_at, completed_at";

function nowIso() {
  return new Date().toISOString();
}

async function validateInput(
  userId: string,
  input: CreateReferenceGenerationInput,
) {
  const parsed = createReferenceGenerationSchema.parse(input);

  if (!getProductById(parsed.productRef)) {
    throw AppError.validation("Selected product was not found.");
  }

  if (parsed.modelSource === "preset") {
    const model = await resolvePresetModel(userId, parsed.modelRef);

    return {
      ...parsed,
      modelImageUrl: model.imageUrl,
    };
  }

  return parsed;
}

export async function createReferenceGeneration(
  userId: string,
  input: CreateReferenceGenerationInput,
): Promise<ReferenceGeneration> {
  const validated = await validateInput(userId, input);
  const supabase = createAdminSupabaseClient();

  const payload: ReferenceGenerationInsert = {
    user_id: userId,
    reference_image_url: validated.referenceImageUrl,
    product_ref: validated.productRef,
    model_ref: validated.modelRef,
    model_source: validated.modelSource,
    model_image_url: validated.modelImageUrl,
    status: "pending",
    ...(validated.userPrompt ? { user_prompt: validated.userPrompt } : {}),
  };

  const { data, error } = await supabase
    .from("reference_generations")
    .insert(payload)
    .select(REFERENCE_GENERATION_COLUMNS)
    .single();

  if (error) {
    if (isMissingUserPromptColumnError(error) && !validated.userPrompt) {
      const fallback = await supabase
        .from("reference_generations")
        .insert({
          user_id: userId,
          reference_image_url: validated.referenceImageUrl,
          product_ref: validated.productRef,
          model_ref: validated.modelRef,
          model_source: validated.modelSource,
          model_image_url: validated.modelImageUrl,
          status: "pending",
        })
        .select(REFERENCE_GENERATION_LIST_COLUMNS)
        .single();

      if (fallback.error) {
        logServerError(
          fallback.error,
          "referenceGenerationService.createReferenceGeneration.fallback",
        );
        throw new AppError("Unable to start generation.", "INTERNAL", 500);
      }

      return { ...fallback.data, user_prompt: null };
    }

    if (isMissingUserPromptColumnError(error) && validated.userPrompt) {
      throw AppError.validation(
        "Direction prompts require a database update. Run migration 007_reference_generations_user_prompt.sql.",
      );
    }

    logServerError(
      error,
      "referenceGenerationService.createReferenceGeneration",
    );
    throw new AppError("Unable to start generation.", "INTERNAL", 500);
  }

  return data;
}

export async function getReferenceGenerationById(
  generationId: string,
  userId?: string,
): Promise<ReferenceGeneration | null> {
  const supabase = createAdminSupabaseClient();

  let query = supabase
    .from("reference_generations")
    .select(REFERENCE_GENERATION_COLUMNS)
    .eq("id", generationId);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    // Fallback when migration 007 (user_prompt) has not been applied yet.
    if (isMissingUserPromptColumnError(error)) {
      return getReferenceGenerationByIdWithoutUserPrompt(generationId, userId);
    }

    logServerError(
      error,
      "referenceGenerationService.getReferenceGenerationById",
    );
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  return data;
}

async function getReferenceGenerationByIdWithoutUserPrompt(
  generationId: string,
  userId?: string,
): Promise<ReferenceGeneration | null> {
  const supabase = createAdminSupabaseClient();

  let query = supabase
    .from("reference_generations")
    .select(REFERENCE_GENERATION_LIST_COLUMNS)
    .eq("id", generationId);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    logServerError(
      error,
      "referenceGenerationService.getReferenceGenerationByIdWithoutUserPrompt",
    );
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  if (!data) {
    return null;
  }

  return { ...data, user_prompt: null };
}

function isMissingUserPromptColumnError(error: {
  message?: string;
  code?: string;
}) {
  const message = error.message?.toLowerCase() ?? "";
  return (
    message.includes("user_prompt") &&
    (message.includes("does not exist") || message.includes("schema cache"))
  );
}

export async function listCompletedReferenceGenerationsForUser(
  userId: string,
  options: { limit?: number; offset?: number } = {},
): Promise<ReferenceGeneration[]> {
  const { limit, offset } =
    listLibraryReferenceGenerationsSchema.parse(options);
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("reference_generations")
    .select(REFERENCE_GENERATION_LIST_COLUMNS)
    .eq("user_id", userId)
    .eq("status", "completed")
    .not("output_url", "is", null)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    logServerError(
      error,
      "referenceGenerationService.listCompletedReferenceGenerationsForUser",
    );
    throw new AppError("Unable to load your library.", "INTERNAL", 500);
  }

  return data ?? [];
}

export async function markReferenceGenerationProcessing(
  generationId: string,
): Promise<ReferenceGeneration> {
  return updateStatus(generationId, {
    status: "processing",
    outputUrl: null,
    error: null,
  });
}

export async function markReferenceGenerationCompleted(
  generationId: string,
  outputUrl: string,
): Promise<ReferenceGeneration> {
  return updateStatus(generationId, {
    status: "completed",
    outputUrl,
    error: null,
  });
}

export async function markReferenceGenerationFailed(
  generationId: string,
  errorMessage: string,
): Promise<ReferenceGeneration> {
  return updateStatus(generationId, {
    status: "failed",
    outputUrl: null,
    error: errorMessage,
  });
}

async function updateStatus(
  generationId: string,
  update: {
    status: ReferenceGeneration["status"];
    outputUrl: string | null;
    error: string | null;
  },
): Promise<ReferenceGeneration> {
  const supabase = createAdminSupabaseClient();
  const timestamp = nowIso();
  const isTerminal =
    update.status === "completed" || update.status === "failed";

  const { data, error } = await supabase
    .from("reference_generations")
    .update({
      status: update.status,
      output_url: update.outputUrl,
      error: update.error,
      updated_at: timestamp,
      completed_at: isTerminal ? timestamp : null,
    })
    .eq("id", generationId)
    .select(REFERENCE_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "referenceGenerationService.updateStatus");
    throw new AppError("Unable to update generation.", "INTERNAL", 500);
  }

  return data;
}

export async function deleteReferenceGeneration(
  userId: string,
  generationId: string,
): Promise<void> {
  const existing = await getReferenceGenerationById(generationId, userId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  const storagePaths: string[] = [];

  if (existing.output_url) {
    const outputPath = getGenerationStoragePath(existing.output_url);
    if (outputPath) {
      storagePaths.push(outputPath);
    }
  }

  const referencePath = getGenerationStoragePath(existing.reference_image_url);
  if (referencePath) {
    storagePaths.push(referencePath);
  }

  if (existing.model_source === "upload") {
    const modelPath = getGenerationStoragePath(existing.model_image_url);
    if (modelPath) {
      storagePaths.push(modelPath);
    }
  }

  await removeGenerationObjects(storagePaths);

  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("reference_generations")
    .delete()
    .eq("id", generationId)
    .eq("user_id", userId);

  if (error) {
    logServerError(
      error,
      "referenceGenerationService.deleteReferenceGeneration",
    );
    throw new AppError("Unable to delete generation.", "INTERNAL", 500);
  }
}
