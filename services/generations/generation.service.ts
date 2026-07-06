import "server-only";

import { getModelById } from "@/features/models/catalog";
import { getProductById } from "@/features/products/catalog";
import { GENERATION_LIST_DEFAULT_LIMIT } from "@/features/generations/constants";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  getGenerationStoragePath,
  removeGenerationObjects,
} from "@/services/storage";
import {
  createGenerationSchema,
  listGenerationsSchema,
  listLibraryGenerationsSchema,
  type CreateGenerationInput,
  type ListLibraryGenerationsInput,
} from "@/schemas/generations/generation.schema";
import type { Generation, GenerationInsert } from "@/types/generation";

const GENERATION_COLUMNS =
  "id, user_id, product_ref, model_ref, model_source, model_image_url, status, output_url, error, created_at, updated_at, completed_at";

function nowIso() {
  return new Date().toISOString();
}

function resolveModelImageUrl(input: CreateGenerationInput): string {
  if (input.modelSource === "upload") {
    return input.modelImageUrl;
  }

  const model = getModelById(input.modelRef);

  if (!model) {
    throw AppError.validation("Selected model was not found.");
  }

  return model.imageUrl;
}

function validateGenerationInput(input: CreateGenerationInput) {
  const parsed = createGenerationSchema.parse(input);

  const product = getProductById(parsed.productRef);

  if (!product) {
    throw AppError.validation("Selected product was not found.");
  }

  if (parsed.modelSource === "preset" && !getModelById(parsed.modelRef)) {
    throw AppError.validation("Selected model was not found.");
  }

  return {
    ...parsed,
    modelImageUrl: resolveModelImageUrl(parsed),
  };
}

export async function createGeneration(
  userId: string,
  input: CreateGenerationInput,
): Promise<Generation> {
  const validated = validateGenerationInput(input);
  const supabase = createAdminSupabaseClient();

  const payload: GenerationInsert = {
    user_id: userId,
    product_ref: validated.productRef,
    model_ref: validated.modelRef,
    model_source: validated.modelSource,
    model_image_url: validated.modelImageUrl,
    status: "pending",
  };

  const { data, error } = await supabase
    .from("generations")
    .insert(payload)
    .select(GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "generationService.createGeneration");
    throw new AppError("Unable to start generation.", "INTERNAL", 500);
  }

  return data;
}

export async function getGenerationById(
  generationId: string,
  userId?: string,
): Promise<Generation | null> {
  const supabase = createAdminSupabaseClient();

  let query = supabase
    .from("generations")
    .select(GENERATION_COLUMNS)
    .eq("id", generationId);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    logServerError(error, "generationService.getGenerationById");
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  return data;
}

export async function listGenerationsForUser(
  userId: string,
  limit = GENERATION_LIST_DEFAULT_LIMIT,
): Promise<Generation[]> {
  const parsedLimit = listGenerationsSchema.parse({ limit }).limit;
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("generations")
    .select(GENERATION_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(parsedLimit);

  if (error) {
    logServerError(error, "generationService.listGenerationsForUser");
    throw new AppError("Unable to load generation history.", "INTERNAL", 500);
  }

  return data ?? [];
}

export type LibraryGenerationsPage = {
  items: Generation[];
  hasMore: boolean;
};

export async function listCompletedGenerationsForUser(
  userId: string,
  options: ListLibraryGenerationsInput,
): Promise<LibraryGenerationsPage> {
  const { limit, offset } = listLibraryGenerationsSchema.parse(options);
  const supabase = createAdminSupabaseClient();

  // Fetch one extra row to detect whether another page exists.
  const { data, error } = await supabase
    .from("generations")
    .select(GENERATION_COLUMNS)
    .eq("user_id", userId)
    .eq("status", "completed")
    .not("output_url", "is", null)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit);

  if (error) {
    logServerError(error, "generationService.listCompletedGenerationsForUser");
    throw new AppError("Unable to load your library.", "INTERNAL", 500);
  }

  const rows = data ?? [];
  const hasMore = rows.length > limit;

  return {
    items: hasMore ? rows.slice(0, limit) : rows,
    hasMore,
  };
}

export async function markGenerationProcessing(
  generationId: string,
): Promise<Generation> {
  return updateGenerationStatus(generationId, {
    status: "processing",
    outputUrl: null,
    error: null,
  });
}

export async function markGenerationCompleted(
  generationId: string,
  outputUrl: string,
): Promise<Generation> {
  return updateGenerationStatus(generationId, {
    status: "completed",
    outputUrl,
    error: null,
  });
}

export async function markGenerationFailed(
  generationId: string,
  errorMessage: string,
): Promise<Generation> {
  return updateGenerationStatus(generationId, {
    status: "failed",
    outputUrl: null,
    error: errorMessage,
  });
}

async function updateGenerationStatus(
  generationId: string,
  update: {
    status: Generation["status"];
    outputUrl: string | null;
    error: string | null;
  },
): Promise<Generation> {
  const supabase = createAdminSupabaseClient();
  const timestamp = nowIso();
  const isTerminal =
    update.status === "completed" || update.status === "failed";

  const { data, error } = await supabase
    .from("generations")
    .update({
      status: update.status,
      output_url: update.outputUrl,
      error: update.error,
      updated_at: timestamp,
      completed_at: isTerminal ? timestamp : null,
    })
    .eq("id", generationId)
    .select(GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "generationService.updateGenerationStatus");
    throw new AppError("Unable to update generation.", "INTERNAL", 500);
  }

  return data;
}

export async function retryGeneration(
  userId: string,
  generationId: string,
): Promise<Generation> {
  const existing = await getGenerationById(generationId, userId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  if (existing.status !== "failed") {
    throw AppError.validation("Only failed generations can be retried.");
  }

  const input: CreateGenerationInput =
    existing.model_source === "upload"
      ? {
          productRef: existing.product_ref,
          modelSource: "upload",
          modelRef: existing.model_ref,
          modelImageUrl: existing.model_image_url,
        }
      : {
          productRef: existing.product_ref,
          modelSource: "preset",
          modelRef: existing.model_ref,
        };

  return createGeneration(userId, input);
}

export async function deleteGeneration(
  userId: string,
  generationId: string,
): Promise<void> {
  const existing = await getGenerationById(generationId, userId);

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

  if (existing.model_source === "upload") {
    const modelPath = getGenerationStoragePath(existing.model_image_url);
    if (modelPath) {
      storagePaths.push(modelPath);
    }
  }

  await removeGenerationObjects(storagePaths);

  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("generations")
    .delete()
    .eq("id", generationId)
    .eq("user_id", userId);

  if (error) {
    logServerError(error, "generationService.deleteGeneration");
    throw new AppError("Unable to delete generation.", "INTERNAL", 500);
  }
}
