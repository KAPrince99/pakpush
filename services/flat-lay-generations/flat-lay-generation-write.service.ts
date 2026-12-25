import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  attachFlatLayGenerationAssetsSchema,
  flatLayBatchIdSchema,
  type AttachFlatLayGenerationAssetsInput,
} from "@/schemas/flat-lay/flat-lay-generation.schema";
import { listLibraryGenerationsSchema } from "@/schemas/generations/generation.schema";
import { getProjectById, touchProjectUpdatedAt } from "@/services/projects";
import {
  generationOwnedStoragePath,
  removeGenerationObjects,
} from "@/services/storage";
import {
  getUserPlan,
  releaseGenerationReservation,
  reserveCreditsForGeneration,
  settleGenerationSlot,
} from "@/services/usage";
import { creditsPerImage } from "@/features/usage/credit-costs";
import { primaryDetectionFromMulti } from "@/lib/ai/flat-lay/detection-from-generation";
import type {
  FlatLayMultiProductDetection,
  FlatLayProductDetection,
} from "@/schemas/flat-lay/product-detection.schema";
import type {
  FlatLayGeneration,
  FlatLayGenerationErrorCode,
  FlatLayGenerationInsert,
  FlatLayOutputMode,
} from "@/types/flat-lay-generation";

const FLAT_LAY_GENERATION_COLUMNS =
  "id, user_id, project_id, top_front_url, top_back_url, bottom_front_url, bottom_back_url, status, stage, output_url, error, error_code, product_category, product_type, recommended_presentation, detection_confidence, detection_json, output_mode, product_image_urls, batch_id, generation_note, background_preset, created_at, updated_at, completed_at";

function nowIso() {
  return new Date().toISOString();
}

function hasRequiredAssets(generation: FlatLayGeneration) {
  return Boolean(
    generation.top_front_url || generation.product_image_urls?.[0],
  );
}

/** Mirror ordered product URLs onto legacy top/bottom front columns (no backs). */
function legacyFrontUrlsFromProductImages(productImageUrls: string[]) {
  return {
    top_front_url: productImageUrls[0] ?? null,
    bottom_front_url: productImageUrls[1] ?? null,
  };
}

export async function createFlatLayGeneration(
  userId: string,
  projectId?: string,
  options?: {
    generationNote?: string | null;
    backgroundPreset?: string | null;
  },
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
    output_mode: "single",
    product_image_urls: null,
    batch_id: null,
    generation_note: options?.generationNote ?? null,
    background_preset: options?.backgroundPreset ?? null,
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

export async function listCompletedFlatLayGenerationsForProjectIds(
  userId: string,
  projectIds: string[],
): Promise<FlatLayGeneration[]> {
  if (projectIds.length === 0) {
    return [];
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("flat_lay_generations")
    .select(FLAT_LAY_GENERATION_COLUMNS)
    .eq("user_id", userId)
    .in("project_id", projectIds)
    .eq("status", "completed")
    .not("output_url", "is", null)
    .order("created_at", { ascending: false });

  if (error) {
    logServerError(
      error,
      "flatLayGenerationService.listCompletedFlatLayGenerationsForProjectIds",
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

/** Completed Flat Lay rows whose output_url is in the given list (caller-owned). */
export async function getCompletedFlatLayGenerationsByOutputUrls(
  userId: string,
  outputUrls: readonly string[],
): Promise<FlatLayGeneration[]> {
  const urls = [...new Set(outputUrls.map((url) => url.trim()).filter(Boolean))];
  if (urls.length === 0) {
    return [];
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("flat_lay_generations")
    .select(FLAT_LAY_GENERATION_COLUMNS)
    .eq("user_id", userId)
    .eq("status", "completed")
    .in("output_url", urls);

  if (error) {
    logServerError(
      error,
      "flatLayGenerationService.getCompletedFlatLayGenerationsByOutputUrls",
    );
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  return data ?? [];
}

export async function listFlatLayGenerationsByBatchId(
  userId: string,
  batchId: string,
): Promise<FlatLayGeneration[]> {
  const parsedBatchId = flatLayBatchIdSchema.parse(batchId);
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("flat_lay_generations")
    .select(FLAT_LAY_GENERATION_COLUMNS)
    .eq("user_id", userId)
    .eq("batch_id", parsedBatchId)
    .order("created_at", { ascending: true });

  if (error) {
    logServerError(
      error,
      "flatLayGenerationService.listFlatLayGenerationsByBatchId",
    );
    throw new AppError("Unable to load Flat Lay batch.", "INTERNAL", 500);
  }

  return data ?? [];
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

  const outputMode: FlatLayOutputMode = parsed.outputMode;
  const productImageUrls = parsed.productImageUrls;
  const batchId =
    outputMode === "separate" ? (parsed.batchId ?? null) : null;
  const legacyFronts = legacyFrontUrlsFromProductImages(productImageUrls);

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("flat_lay_generations")
    .update({
      top_front_url: legacyFronts.top_front_url,
      top_back_url: null,
      bottom_front_url: legacyFronts.bottom_front_url,
      bottom_back_url: null,
      output_mode: outputMode,
      product_image_urls: productImageUrls,
      batch_id: batchId,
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

/**
 * Persist multi-product detection: scalar columns from products[0] for banners,
 * full products + compositionType in detection_json.
 */
export async function saveFlatLayGenerationMultiDetection(
  generationId: string,
  multi: FlatLayMultiProductDetection,
): Promise<FlatLayGeneration> {
  const primary = primaryDetectionFromMulti(multi);

  return updateGeneration(generationId, {
    status: "processing",
    stage: "detecting",
    product_category: primary.category,
    product_type: primary.productType,
    recommended_presentation: primary.recommendedPresentation,
    detection_confidence: primary.confidence,
    detection_json: {
      ...primary,
      products: multi.products,
      compositionType: multi.compositionType,
    },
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

  const generation = await updateGeneration(generationId, {
    status: "completed",
    stage: "saving",
    output_url: outputUrl,
    error: null,
    error_code: null,
    completed_at: timestamp,
  });

  if (generation.project_id) {
    await touchProjectUpdatedAt(generation.project_id);
  }

  await settleGenerationSlot({
    userId: generation.user_id,
    tool: "flat_lay",
    generationId: generation.id,
    imageSlot: "output",
  });
  try {
    await releaseGenerationReservation({
      userId: generation.user_id,
      tool: "flat_lay",
      generationId: generation.id,
    });
  } catch (error) {
    logServerError(error, "flatLayGenerationService.releaseAfterComplete");
  }

  return generation;
}

export async function markFlatLayGenerationFailed(
  generationId: string,
  errorMessage: string,
  errorCode: FlatLayGenerationErrorCode,
  outputUrl?: string | null,
): Promise<FlatLayGeneration> {
  const timestamp = nowIso();

  const generation = await updateGeneration(generationId, {
    status: "failed",
    error: errorMessage,
    error_code: errorCode,
    ...(outputUrl !== undefined ? { output_url: outputUrl } : {}),
    completed_at: timestamp,
  });

  try {
    await releaseGenerationReservation({
      userId: generation.user_id,
      tool: "flat_lay",
      generationId: generation.id,
    });
  } catch (error) {
    logServerError(error, "flatLayGenerationService.releaseAfterFail");
  }

  return generation;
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

  const billingPlan = await getUserPlan(userId);
  await reserveCreditsForGeneration({
    userId,
    tool: "flat_lay",
    generationId,
    amount: creditsPerImage("flat_lay"),
    billingPlan,
  });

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
    ...(generation.product_image_urls ?? []),
  ];

  const paths = new Set<string>();

  for (const url of urls) {
    if (!url) {
      continue;
    }

    const path = generationOwnedStoragePath(url);
    if (path) {
      paths.add(path);
    }
  }

  return [...paths];
}

export type DeleteFlatLayGenerationResult = {
  id: string;
  batchId: string | null;
  deletedIds: string[];
};

export async function deleteFlatLayGeneration(
  userId: string,
  generationId: string,
): Promise<DeleteFlatLayGenerationResult> {
  const existing = await getFlatLayGenerationById(generationId, userId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  const siblings = existing.batch_id
    ? await listFlatLayGenerationsByBatchId(userId, existing.batch_id)
    : [existing];

  const paths = new Set<string>();
  for (const sibling of siblings) {
    for (const path of collectStoredPaths(sibling)) {
      paths.add(path);
    }
  }

  await removeGenerationObjects([...paths]);

  const deletedIds = siblings.map((sibling) => sibling.id);
  const supabase = createAdminSupabaseClient();

  const { error } = existing.batch_id
    ? await supabase
        .from("flat_lay_generations")
        .delete()
        .eq("batch_id", existing.batch_id)
        .eq("user_id", userId)
    : await supabase
        .from("flat_lay_generations")
        .delete()
        .eq("id", generationId)
        .eq("user_id", userId);

  if (error) {
    logServerError(error, "flatLayGenerationService.deleteFlatLayGeneration");
    throw new AppError("Unable to delete generation.", "INTERNAL", 500);
  }

  return {
    id: generationId,
    batchId: existing.batch_id,
    deletedIds,
  };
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
  output_mode?: FlatLayOutputMode;
  product_image_urls?: string[] | null;
  batch_id?: string | null;
  completed_at?: string | null;
};
