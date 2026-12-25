import "server-only";

import { CUSTOM_PRODUCT_REF, getProductById } from "@/features/products/catalog";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  createReferenceGenerationSchema,
  listLibraryReferenceGenerationsSchema,
  type CreateReferenceGenerationInput,
} from "@/schemas/reference/reference-generation.schema";
import {
  generationOwnedStoragePath,
  removeGenerationObjects,
} from "@/services/storage";
import { resolvePresetModel } from "@/services/user-models";
import type {
  ReferenceGeneration,
  ReferenceGenerationInsert,
} from "@/types/reference-generation";

const REFERENCE_GENERATION_COLUMNS =
  "id, user_id, reference_image_url, product_ref, model_ref, model_source, model_image_url, clothing_image_url, product_image_url, user_prompt, status, output_url, error, created_at, updated_at, completed_at";

const REFERENCE_GENERATION_COLUMNS_WITHOUT_PRODUCT =
  "id, user_id, reference_image_url, product_ref, model_ref, model_source, model_image_url, clothing_image_url, user_prompt, status, output_url, error, created_at, updated_at, completed_at";

const REFERENCE_GENERATION_COLUMNS_WITHOUT_CLOTHING =
  "id, user_id, reference_image_url, product_ref, model_ref, model_source, model_image_url, product_image_url, user_prompt, status, output_url, error, created_at, updated_at, completed_at";

const REFERENCE_GENERATION_COLUMNS_LEGACY =
  "id, user_id, reference_image_url, product_ref, model_ref, model_source, model_image_url, status, output_url, error, created_at, updated_at, completed_at";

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
  row: Omit<ReferenceGeneration, "clothing_image_url" | "product_image_url"> & {
    clothing_image_url?: string | null;
    product_image_url?: string | null;
  },
): ReferenceGeneration {
  return {
    ...row,
    clothing_image_url: row.clothing_image_url ?? null,
    product_image_url: row.product_image_url ?? null,
  };
}

function withNullClothing(
  row: Omit<ReferenceGeneration, "clothing_image_url" | "product_image_url"> & {
    clothing_image_url?: string | null;
    product_image_url?: string | null;
  },
): ReferenceGeneration {
  return withOptionalImageColumns(row);
}

function nowIso() {
  return new Date().toISOString();
}

async function validateInput(
  userId: string,
  input: CreateReferenceGenerationInput,
) {
  const parsed = createReferenceGenerationSchema.parse(input);

  if (parsed.productImageUrl) {
    if (parsed.productRef !== CUSTOM_PRODUCT_REF) {
      throw AppError.validation("Custom glasses uploads must use the custom product.");
    }
  } else if (!getProductById(parsed.productRef)) {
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
    ...(validated.clothingImageUrl
      ? { clothing_image_url: validated.clothingImageUrl }
      : { clothing_image_url: null }),
    ...(validated.productImageUrl
      ? { product_image_url: validated.productImageUrl }
      : { product_image_url: null }),
  };

  const { data, error } = await supabase
    .from("reference_generations")
    .insert(payload)
    .select(REFERENCE_GENERATION_COLUMNS)
    .single();

  if (error) {
    if (isMissingProductImageColumnError(error) && validated.productImageUrl) {
      throw AppError.validation(
        "Custom glasses uploads require a database update. Run migration 015_reference_generations_product_image.sql.",
      );
    }

    if (isMissingProductImageColumnError(error)) {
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
          ...(validated.userPrompt ? { user_prompt: validated.userPrompt } : {}),
          ...(validated.clothingImageUrl
            ? { clothing_image_url: validated.clothingImageUrl }
            : { clothing_image_url: null }),
        })
        .select(REFERENCE_GENERATION_COLUMNS_WITHOUT_PRODUCT)
        .single();

      if (fallback.error) {
        logServerError(
          fallback.error,
          "referenceGenerationService.createReferenceGeneration.withoutProduct",
        );
        throw new AppError("Unable to start generation.", "INTERNAL", 500);
      }

      return withOptionalImageColumns(fallback.data);
    }

    if (isMissingClothingColumnError(error) && validated.clothingImageUrl) {
      throw AppError.validation(
        "Clothing uploads require a database update. Run migration 013_reference_generations_clothing_image.sql.",
      );
    }

    if (isMissingClothingColumnError(error)) {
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
          ...(validated.userPrompt ? { user_prompt: validated.userPrompt } : {}),
          ...(validated.productImageUrl
            ? { product_image_url: validated.productImageUrl }
            : { product_image_url: null }),
        })
        .select(REFERENCE_GENERATION_COLUMNS_WITHOUT_CLOTHING)
        .single();

      if (fallback.error) {
        if (isMissingUserPromptColumnError(fallback.error) && !validated.userPrompt) {
          const legacy = await supabase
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
            .select(
              "id, user_id, reference_image_url, product_ref, model_ref, model_source, model_image_url, status, output_url, error, created_at, updated_at, completed_at",
            )
            .single();

          if (legacy.error) {
            logServerError(
              legacy.error,
              "referenceGenerationService.createReferenceGeneration.legacy",
            );
            throw new AppError("Unable to start generation.", "INTERNAL", 500);
          }

          return {
            ...legacy.data,
            user_prompt: null,
            clothing_image_url: null,
            product_image_url: null,
          };
        }

        logServerError(
          fallback.error,
          "referenceGenerationService.createReferenceGeneration.fallback",
        );
        throw new AppError("Unable to start generation.", "INTERNAL", 500);
      }

      return withNullClothing(fallback.data);
    }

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
        .select(REFERENCE_GENERATION_COLUMNS_WITHOUT_CLOTHING)
        .single();

      if (fallback.error) {
        logServerError(
          fallback.error,
          "referenceGenerationService.createReferenceGeneration.fallback",
        );
        throw new AppError("Unable to start generation.", "INTERNAL", 500);
      }

      return { ...fallback.data, user_prompt: null, clothing_image_url: null, product_image_url: null };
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

  return withOptionalImageColumns(data);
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
    if (isMissingProductImageColumnError(error)) {
      return getReferenceGenerationByIdWithoutProduct(generationId, userId);
    }

    if (isMissingClothingColumnError(error)) {
      return getReferenceGenerationByIdWithoutClothing(generationId, userId);
    }

    if (isMissingUserPromptColumnError(error)) {
      return getReferenceGenerationByIdWithoutUserPrompt(generationId, userId);
    }

    logServerError(
      error,
      "referenceGenerationService.getReferenceGenerationById",
    );
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  return data ? withOptionalImageColumns(data) : null;
}

async function getReferenceGenerationByIdWithoutProduct(
  generationId: string,
  userId?: string,
): Promise<ReferenceGeneration | null> {
  const supabase = createAdminSupabaseClient();

  let query = supabase
    .from("reference_generations")
    .select(REFERENCE_GENERATION_COLUMNS_WITHOUT_PRODUCT)
    .eq("id", generationId);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    if (isMissingClothingColumnError(error)) {
      return getReferenceGenerationByIdWithoutClothing(generationId, userId);
    }

    if (isMissingUserPromptColumnError(error)) {
      return getReferenceGenerationByIdWithoutUserPrompt(generationId, userId);
    }

    logServerError(
      error,
      "referenceGenerationService.getReferenceGenerationByIdWithoutProduct",
    );
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  return data ? withOptionalImageColumns(data) : null;
}

async function getReferenceGenerationByIdWithoutClothing(
  generationId: string,
  userId?: string,
): Promise<ReferenceGeneration | null> {
  const supabase = createAdminSupabaseClient();

  let query = supabase
    .from("reference_generations")
    .select(REFERENCE_GENERATION_COLUMNS_WITHOUT_CLOTHING)
    .eq("id", generationId);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    if (isMissingProductImageColumnError(error)) {
      return getReferenceGenerationByIdWithoutUserPrompt(generationId, userId);
    }

    if (isMissingUserPromptColumnError(error)) {
      return getReferenceGenerationByIdWithoutUserPrompt(generationId, userId);
    }

    logServerError(
      error,
      "referenceGenerationService.getReferenceGenerationByIdWithoutClothing",
    );
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  return data ? withNullClothing(data) : null;
}

async function getReferenceGenerationByIdWithoutUserPrompt(
  generationId: string,
  userId?: string,
): Promise<ReferenceGeneration | null> {
  const supabase = createAdminSupabaseClient();

  let query = supabase
    .from("reference_generations")
    .select(REFERENCE_GENERATION_COLUMNS_LEGACY)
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

  return { ...data, user_prompt: null, clothing_image_url: null, product_image_url: null };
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
    .select(REFERENCE_GENERATION_COLUMNS)
    .eq("user_id", userId)
    .eq("status", "completed")
    .not("output_url", "is", null)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error && isMissingProductImageColumnError(error)) {
    const fallback = await supabase
      .from("reference_generations")
      .select(REFERENCE_GENERATION_COLUMNS_WITHOUT_PRODUCT)
      .eq("user_id", userId)
      .eq("status", "completed")
      .not("output_url", "is", null)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (fallback.error) {
      logServerError(
        fallback.error,
        "referenceGenerationService.listCompletedReferenceGenerationsForUser",
      );
      throw new AppError("Unable to load your library.", "INTERNAL", 500);
    }

    return (fallback.data ?? []).map(withOptionalImageColumns);
  }

  if (error && isMissingClothingColumnError(error)) {
    const fallback = await supabase
      .from("reference_generations")
      .select(REFERENCE_GENERATION_COLUMNS_WITHOUT_CLOTHING)
      .eq("user_id", userId)
      .eq("status", "completed")
      .not("output_url", "is", null)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (fallback.error) {
      logServerError(
        fallback.error,
        "referenceGenerationService.listCompletedReferenceGenerationsForUser",
      );
      throw new AppError("Unable to load your library.", "INTERNAL", 500);
    }

    return (fallback.data ?? []).map(withNullClothing);
  }

  if (error) {
    logServerError(
      error,
      "referenceGenerationService.listCompletedReferenceGenerationsForUser",
    );
    throw new AppError("Unable to load your library.", "INTERNAL", 500);
  }

  return (data ?? []).map(withOptionalImageColumns);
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

  if (error && isMissingProductImageColumnError(error)) {
    const fallback = await supabase
      .from("reference_generations")
      .update({
        status: update.status,
        output_url: update.outputUrl,
        error: update.error,
        updated_at: timestamp,
        completed_at: isTerminal ? timestamp : null,
      })
      .eq("id", generationId)
      .select(REFERENCE_GENERATION_COLUMNS_WITHOUT_PRODUCT)
      .single();

    if (fallback.error) {
      logServerError(
        fallback.error,
        "referenceGenerationService.updateStatus",
      );
      throw new AppError("Unable to update generation.", "INTERNAL", 500);
    }

    return withOptionalImageColumns(fallback.data);
  }

  if (error && isMissingClothingColumnError(error)) {
    const fallback = await supabase
      .from("reference_generations")
      .update({
        status: update.status,
        output_url: update.outputUrl,
        error: update.error,
        updated_at: timestamp,
        completed_at: isTerminal ? timestamp : null,
      })
      .eq("id", generationId)
      .select(REFERENCE_GENERATION_COLUMNS_WITHOUT_CLOTHING)
      .single();

    if (fallback.error) {
      logServerError(
        fallback.error,
        "referenceGenerationService.updateStatus",
      );
      throw new AppError("Unable to update generation.", "INTERNAL", 500);
    }

    return withNullClothing(fallback.data);
  }

  if (error) {
    logServerError(error, "referenceGenerationService.updateStatus");
    throw new AppError("Unable to update generation.", "INTERNAL", 500);
  }

  return withOptionalImageColumns(data);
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
    const outputPath = generationOwnedStoragePath(existing.output_url);
    if (outputPath) {
      storagePaths.push(outputPath);
    }
  }

  const referencePath = generationOwnedStoragePath(existing.reference_image_url);
  if (referencePath) {
    storagePaths.push(referencePath);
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
