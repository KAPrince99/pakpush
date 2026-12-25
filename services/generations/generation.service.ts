import "server-only";

import { CUSTOM_PRODUCT_REF, getProductById } from "@/features/products/catalog";
import { GENERATION_LIST_DEFAULT_LIMIT } from "@/features/generations/constants";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  generationOwnedStoragePath,
  removeGenerationObjects,
} from "@/services/storage";
import { resolvePresetModel } from "@/services/user-models";
import {
  createGenerationSchema,
  listGenerationsSchema,
  listLibraryGenerationsSchema,
  type CreateGenerationInput,
  type ListLibraryGenerationsInput,
} from "@/schemas/generations/generation.schema";
import type { Generation, GenerationInsert } from "@/types/generation";

const GENERATION_COLUMNS =
  "id, user_id, product_ref, model_ref, model_source, model_image_url, clothing_image_url, product_image_url, status, output_url, error, created_at, updated_at, completed_at";

const GENERATION_COLUMNS_WITHOUT_PRODUCT =
  "id, user_id, product_ref, model_ref, model_source, model_image_url, clothing_image_url, status, output_url, error, created_at, updated_at, completed_at";

const GENERATION_COLUMNS_WITHOUT_CLOTHING =
  "id, user_id, product_ref, model_ref, model_source, model_image_url, product_image_url, status, output_url, error, created_at, updated_at, completed_at";

const GENERATION_COLUMNS_LEGACY =
  "id, user_id, product_ref, model_ref, model_source, model_image_url, status, output_url, error, created_at, updated_at, completed_at";

function isMissingColumnError(error: { message?: string }, column: string) {
  const message = error.message?.toLowerCase() ?? "";
  return (
    message.includes(column) &&
    (message.includes("does not exist") || message.includes("schema cache"))
  );
}

function isMissingClothingColumnError(error: { message?: string }) {
  return isMissingColumnError(error, "clothing_image_url");
}

function isMissingProductImageColumnError(error: { message?: string }) {
  return isMissingColumnError(error, "product_image_url");
}

function withOptionalImageColumns(
  row: Omit<Generation, "clothing_image_url" | "product_image_url"> & {
    clothing_image_url?: string | null;
    product_image_url?: string | null;
  },
): Generation {
  return {
    ...row,
    clothing_image_url: row.clothing_image_url ?? null,
    product_image_url: row.product_image_url ?? null,
  };
}

function withNullClothing(
  row: Omit<Generation, "clothing_image_url" | "product_image_url"> & {
    clothing_image_url?: string | null;
    product_image_url?: string | null;
  },
): Generation {
  return withOptionalImageColumns(row);
}

function nowIso() {
  return new Date().toISOString();
}

async function validateGenerationInput(
  userId: string,
  input: CreateGenerationInput,
) {
  const parsed = createGenerationSchema.parse(input);

  const product = getProductById(parsed.productRef);

  if (parsed.productImageUrl) {
    if (parsed.productRef !== CUSTOM_PRODUCT_REF) {
      throw AppError.validation("Custom glasses uploads must use the custom product.");
    }
  } else if (!product) {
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

export async function createGeneration(
  userId: string,
  input: CreateGenerationInput,
): Promise<Generation> {
  const validated = await validateGenerationInput(userId, input);
  const supabase = createAdminSupabaseClient();

  const payload: GenerationInsert = {
    user_id: userId,
    product_ref: validated.productRef,
    model_ref: validated.modelRef,
    model_source: validated.modelSource,
    model_image_url: validated.modelImageUrl,
    status: "pending",
    ...(validated.clothingImageUrl
      ? { clothing_image_url: validated.clothingImageUrl }
      : { clothing_image_url: null }),
    ...(validated.productImageUrl
      ? { product_image_url: validated.productImageUrl }
      : { product_image_url: null }),
  };

  const { data, error } = await supabase
    .from("generations")
    .insert(payload)
    .select(GENERATION_COLUMNS)
    .single();

  if (error) {
    if (isMissingProductImageColumnError(error) && validated.productImageUrl) {
      throw AppError.validation(
        "Custom glasses uploads require a database update. Run migration 014_generations_product_image.sql.",
      );
    }

    if (isMissingClothingColumnError(error) && validated.clothingImageUrl) {
      throw AppError.validation(
        "Clothing uploads require a database update. Run migration 012_generations_clothing_image.sql.",
      );
    }

    if (isMissingProductImageColumnError(error)) {
      const fallback = await supabase
        .from("generations")
        .insert({
          user_id: userId,
          product_ref: validated.productRef,
          model_ref: validated.modelRef,
          model_source: validated.modelSource,
          model_image_url: validated.modelImageUrl,
          status: "pending",
          ...(validated.clothingImageUrl
            ? { clothing_image_url: validated.clothingImageUrl }
            : { clothing_image_url: null }),
        })
        .select(GENERATION_COLUMNS_WITHOUT_PRODUCT)
        .single();

      if (fallback.error && isMissingClothingColumnError(fallback.error)) {
        const legacy = await supabase
          .from("generations")
          .insert({
            user_id: userId,
            product_ref: validated.productRef,
            model_ref: validated.modelRef,
            model_source: validated.modelSource,
            model_image_url: validated.modelImageUrl,
            status: "pending",
          })
          .select(GENERATION_COLUMNS_LEGACY)
          .single();

        if (legacy.error) {
          logServerError(
            legacy.error,
            "generationService.createGeneration.legacy",
          );
          throw new AppError("Unable to start generation.", "INTERNAL", 500);
        }

        return withOptionalImageColumns(legacy.data);
      }

      if (fallback.error) {
        logServerError(
          fallback.error,
          "generationService.createGeneration.withoutProduct",
        );
        throw new AppError("Unable to start generation.", "INTERNAL", 500);
      }

      return withOptionalImageColumns(fallback.data);
    }

    if (isMissingClothingColumnError(error)) {
      const fallback = await supabase
        .from("generations")
        .insert({
          user_id: userId,
          product_ref: validated.productRef,
          model_ref: validated.modelRef,
          model_source: validated.modelSource,
          model_image_url: validated.modelImageUrl,
          status: "pending",
          ...(validated.productImageUrl
            ? { product_image_url: validated.productImageUrl }
            : { product_image_url: null }),
        })
        .select(GENERATION_COLUMNS_WITHOUT_CLOTHING)
        .single();

      if (fallback.error) {
        logServerError(
          fallback.error,
          "generationService.createGeneration.fallback",
        );
        throw new AppError("Unable to start generation.", "INTERNAL", 500);
      }

      return withOptionalImageColumns(fallback.data);
    }

    logServerError(error, "generationService.createGeneration");
    throw new AppError("Unable to start generation.", "INTERNAL", 500);
  }

  return withOptionalImageColumns(data);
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

  if (error && isMissingProductImageColumnError(error)) {
    let fallbackQuery = supabase
      .from("generations")
      .select(GENERATION_COLUMNS_WITHOUT_PRODUCT)
      .eq("id", generationId);

    if (userId) {
      fallbackQuery = fallbackQuery.eq("user_id", userId);
    }

    const fallback = await fallbackQuery.maybeSingle();

    if (fallback.error && isMissingClothingColumnError(fallback.error)) {
      let legacyQuery = supabase
        .from("generations")
        .select(GENERATION_COLUMNS_LEGACY)
        .eq("id", generationId);

      if (userId) {
        legacyQuery = legacyQuery.eq("user_id", userId);
      }

      const legacy = await legacyQuery.maybeSingle();

      if (legacy.error) {
        logServerError(legacy.error, "generationService.getGenerationById");
        throw new AppError("Unable to load generation.", "INTERNAL", 500);
      }

      return legacy.data ? withOptionalImageColumns(legacy.data) : null;
    }

    if (fallback.error) {
      logServerError(fallback.error, "generationService.getGenerationById");
      throw new AppError("Unable to load generation.", "INTERNAL", 500);
    }

    return fallback.data ? withOptionalImageColumns(fallback.data) : null;
  }

  if (error && isMissingClothingColumnError(error)) {
    let fallbackQuery = supabase
      .from("generations")
      .select(GENERATION_COLUMNS_LEGACY)
      .eq("id", generationId);

    if (userId) {
      fallbackQuery = fallbackQuery.eq("user_id", userId);
    }

    const fallback = await fallbackQuery.maybeSingle();

    if (fallback.error) {
      logServerError(fallback.error, "generationService.getGenerationById");
      throw new AppError("Unable to load generation.", "INTERNAL", 500);
    }

    return fallback.data ? withNullClothing(fallback.data) : null;
  }

  if (error) {
    logServerError(error, "generationService.getGenerationById");
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  return data ? withOptionalImageColumns(data) : null;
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

  if (error && isMissingProductImageColumnError(error)) {
    const fallback = await supabase
      .from("generations")
      .select(GENERATION_COLUMNS_WITHOUT_PRODUCT)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(parsedLimit);

    if (fallback.error && isMissingClothingColumnError(fallback.error)) {
      const legacy = await supabase
        .from("generations")
        .select(GENERATION_COLUMNS_LEGACY)
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(parsedLimit);

      if (legacy.error) {
        logServerError(legacy.error, "generationService.listGenerationsForUser");
        throw new AppError("Unable to load generation history.", "INTERNAL", 500);
      }

      return (legacy.data ?? []).map(withOptionalImageColumns);
    }

    if (fallback.error) {
      logServerError(fallback.error, "generationService.listGenerationsForUser");
      throw new AppError("Unable to load generation history.", "INTERNAL", 500);
    }

    return (fallback.data ?? []).map(withOptionalImageColumns);
  }

  if (error && isMissingClothingColumnError(error)) {
    const fallback = await supabase
      .from("generations")
      .select(GENERATION_COLUMNS_LEGACY)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(parsedLimit);

    if (fallback.error) {
      logServerError(fallback.error, "generationService.listGenerationsForUser");
      throw new AppError("Unable to load generation history.", "INTERNAL", 500);
    }

    return (fallback.data ?? []).map(withNullClothing);
  }

  if (error) {
    logServerError(error, "generationService.listGenerationsForUser");
    throw new AppError("Unable to load generation history.", "INTERNAL", 500);
  }

  return (data ?? []).map(withOptionalImageColumns);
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

  if (error && isMissingProductImageColumnError(error)) {
    const fallback = await supabase
      .from("generations")
      .select(GENERATION_COLUMNS_WITHOUT_PRODUCT)
      .eq("user_id", userId)
      .eq("status", "completed")
      .not("output_url", "is", null)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit);

    if (fallback.error && isMissingClothingColumnError(fallback.error)) {
      const legacy = await supabase
        .from("generations")
        .select(GENERATION_COLUMNS_LEGACY)
        .eq("user_id", userId)
        .eq("status", "completed")
        .not("output_url", "is", null)
        .order("created_at", { ascending: false })
        .range(offset, offset + limit);

      if (legacy.error) {
        logServerError(
          legacy.error,
          "generationService.listCompletedGenerationsForUser",
        );
        throw new AppError("Unable to load your library.", "INTERNAL", 500);
      }

      const legacyRows = (legacy.data ?? []).map(withOptionalImageColumns);
      const legacyHasMore = legacyRows.length > limit;

      return {
        items: legacyHasMore ? legacyRows.slice(0, limit) : legacyRows,
        hasMore: legacyHasMore,
      };
    }

    if (fallback.error) {
      logServerError(
        fallback.error,
        "generationService.listCompletedGenerationsForUser",
      );
      throw new AppError("Unable to load your library.", "INTERNAL", 500);
    }

    const fallbackRows = (fallback.data ?? []).map(withOptionalImageColumns);
    const fallbackHasMore = fallbackRows.length > limit;

    return {
      items: fallbackHasMore ? fallbackRows.slice(0, limit) : fallbackRows,
      hasMore: fallbackHasMore,
    };
  }

  if (error && isMissingClothingColumnError(error)) {
    const fallback = await supabase
      .from("generations")
      .select(GENERATION_COLUMNS_LEGACY)
      .eq("user_id", userId)
      .eq("status", "completed")
      .not("output_url", "is", null)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit);

    if (fallback.error) {
      logServerError(
        fallback.error,
        "generationService.listCompletedGenerationsForUser",
      );
      throw new AppError("Unable to load your library.", "INTERNAL", 500);
    }

    const fallbackRows = (fallback.data ?? []).map(withNullClothing);
    const fallbackHasMore = fallbackRows.length > limit;

    return {
      items: fallbackHasMore ? fallbackRows.slice(0, limit) : fallbackRows,
      hasMore: fallbackHasMore,
    };
  }

  if (error) {
    logServerError(error, "generationService.listCompletedGenerationsForUser");
    throw new AppError("Unable to load your library.", "INTERNAL", 500);
  }

  const rows = (data ?? []).map(withOptionalImageColumns);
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

  if (error && isMissingProductImageColumnError(error)) {
    const fallback = await supabase
      .from("generations")
      .update({
        status: update.status,
        output_url: update.outputUrl,
        error: update.error,
        updated_at: timestamp,
        completed_at: isTerminal ? timestamp : null,
      })
      .eq("id", generationId)
      .select(GENERATION_COLUMNS_WITHOUT_PRODUCT)
      .single();

    if (fallback.error && isMissingClothingColumnError(fallback.error)) {
      const legacy = await supabase
        .from("generations")
        .update({
          status: update.status,
          output_url: update.outputUrl,
          error: update.error,
          updated_at: timestamp,
          completed_at: isTerminal ? timestamp : null,
        })
        .eq("id", generationId)
        .select(GENERATION_COLUMNS_LEGACY)
        .single();

      if (legacy.error) {
        logServerError(
          legacy.error,
          "generationService.updateGenerationStatus",
        );
        throw new AppError("Unable to update generation.", "INTERNAL", 500);
      }

      return withOptionalImageColumns(legacy.data);
    }

    if (fallback.error) {
      logServerError(
        fallback.error,
        "generationService.updateGenerationStatus",
      );
      throw new AppError("Unable to update generation.", "INTERNAL", 500);
    }

    return withOptionalImageColumns(fallback.data);
  }

  if (error && isMissingClothingColumnError(error)) {
    const fallback = await supabase
      .from("generations")
      .update({
        status: update.status,
        output_url: update.outputUrl,
        error: update.error,
        updated_at: timestamp,
        completed_at: isTerminal ? timestamp : null,
      })
      .eq("id", generationId)
      .select(GENERATION_COLUMNS_LEGACY)
      .single();

    if (fallback.error) {
      logServerError(
        fallback.error,
        "generationService.updateGenerationStatus",
      );
      throw new AppError("Unable to update generation.", "INTERNAL", 500);
    }

    return withNullClothing(fallback.data);
  }

  if (error) {
    logServerError(error, "generationService.updateGenerationStatus");
    throw new AppError("Unable to update generation.", "INTERNAL", 500);
  }

  return withOptionalImageColumns(data);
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

  const clothingImageUrl = existing.clothing_image_url ?? undefined;
  const productImageUrl = existing.product_image_url ?? undefined;
  const input: CreateGenerationInput =
    existing.model_source === "upload"
      ? {
          productRef: existing.product_ref,
          productImageUrl,
          modelSource: "upload",
          modelRef: existing.model_ref,
          modelImageUrl: existing.model_image_url,
          clothingImageUrl,
        }
      : {
          productRef: existing.product_ref,
          productImageUrl,
          modelSource: "preset",
          modelRef: existing.model_ref,
          clothingImageUrl,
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
    const outputPath = generationOwnedStoragePath(existing.output_url);
    if (outputPath) {
      storagePaths.push(outputPath);
    }
  }

  if (existing.model_source === "upload") {
    const modelPath = generationOwnedStoragePath(existing.model_image_url);
    if (modelPath) {
      storagePaths.push(modelPath);
    }
  }

  if (existing.clothing_image_url) {
    const clothingPath = generationOwnedStoragePath(existing.clothing_image_url);
    if (clothingPath) {
      storagePaths.push(clothingPath);
    }
  }

  if (existing.product_image_url) {
    const productPath = generationOwnedStoragePath(existing.product_image_url);
    if (productPath) {
      storagePaths.push(productPath);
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
