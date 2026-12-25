import "server-only";

import { getProductById, isCustomProductRef } from "@/features/products/catalog";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  createCampaignGenerationSchema,
  listLibraryCampaignGenerationsSchema,
  type CreateCampaignGenerationInput,
} from "@/schemas/campaign/campaign-generation.schema";
import {
  generationOwnedStoragePath,
  removeGenerationObjects,
} from "@/services/storage";
import type {
  CampaignGeneration,
  CampaignGenerationInsert,
} from "@/types/campaign-generation";

const CAMPAIGN_GENERATION_COLUMNS =
  "id, user_id, reference_image_url, product_ref, product_image_url, product_name, user_prompt, status, output_url, error, created_at, updated_at, completed_at";

function nowIso() {
  return new Date().toISOString();
}

function validateInput(input: CreateCampaignGenerationInput) {
  const parsed = createCampaignGenerationSchema.parse(input);

  if (
    !isCustomProductRef(parsed.productRef) &&
    !getProductById(parsed.productRef)
  ) {
    throw AppError.validation("Selected product was not found.");
  }

  return parsed;
}

export async function createCampaignGeneration(
  userId: string,
  input: CreateCampaignGenerationInput,
): Promise<CampaignGeneration> {
  const validated = validateInput(input);
  const supabase = createAdminSupabaseClient();

  const payload: CampaignGenerationInsert = {
    user_id: userId,
    reference_image_url: validated.referenceImageUrl,
    product_ref: validated.productRef,
    product_image_url: validated.productImageUrl,
    product_name: validated.productName ?? null,
    status: "pending",
    ...(validated.userPrompt ? { user_prompt: validated.userPrompt } : {}),
  };

  const { data, error } = await supabase
    .from("campaign_generations")
    .insert(payload)
    .select(CAMPAIGN_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "campaignGenerationService.createCampaignGeneration");
    throw new AppError("Unable to start generation.", "INTERNAL", 500);
  }

  return data;
}

export async function getCampaignGenerationById(
  generationId: string,
  userId?: string,
): Promise<CampaignGeneration | null> {
  const supabase = createAdminSupabaseClient();

  let query = supabase
    .from("campaign_generations")
    .select(CAMPAIGN_GENERATION_COLUMNS)
    .eq("id", generationId);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    logServerError(
      error,
      "campaignGenerationService.getCampaignGenerationById",
    );
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  return data;
}

export async function listCompletedCampaignGenerationsForUser(
  userId: string,
  options: { limit?: number; offset?: number } = {},
): Promise<CampaignGeneration[]> {
  const { limit, offset } = listLibraryCampaignGenerationsSchema.parse(options);
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("campaign_generations")
    .select(CAMPAIGN_GENERATION_COLUMNS)
    .eq("user_id", userId)
    .eq("status", "completed")
    .not("output_url", "is", null)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    logServerError(
      error,
      "campaignGenerationService.listCompletedCampaignGenerationsForUser",
    );
    throw new AppError("Unable to load your library.", "INTERNAL", 500);
  }

  return data ?? [];
}

export async function markCampaignGenerationProcessing(
  generationId: string,
): Promise<CampaignGeneration> {
  return updateStatus(generationId, {
    status: "processing",
    outputUrl: null,
    error: null,
  });
}

export async function markCampaignGenerationCompleted(
  generationId: string,
  outputUrl: string,
): Promise<CampaignGeneration> {
  return updateStatus(generationId, {
    status: "completed",
    outputUrl,
    error: null,
  });
}

export async function markCampaignGenerationFailed(
  generationId: string,
  errorMessage: string,
): Promise<CampaignGeneration> {
  return updateStatus(generationId, {
    status: "failed",
    outputUrl: null,
    error: errorMessage,
  });
}

async function updateStatus(
  generationId: string,
  update: {
    status: CampaignGeneration["status"];
    outputUrl: string | null;
    error: string | null;
  },
): Promise<CampaignGeneration> {
  const supabase = createAdminSupabaseClient();
  const timestamp = nowIso();
  const isTerminal =
    update.status === "completed" || update.status === "failed";

  const { data, error } = await supabase
    .from("campaign_generations")
    .update({
      status: update.status,
      output_url: update.outputUrl,
      error: update.error,
      updated_at: timestamp,
      completed_at: isTerminal ? timestamp : null,
    })
    .eq("id", generationId)
    .select(CAMPAIGN_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "campaignGenerationService.updateStatus");
    throw new AppError("Unable to update generation.", "INTERNAL", 500);
  }

  return data;
}

export async function deleteCampaignGeneration(
  userId: string,
  generationId: string,
): Promise<void> {
  const existing = await getCampaignGenerationById(generationId, userId);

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

  if (isCustomProductRef(existing.product_ref)) {
    const productPath = generationOwnedStoragePath(existing.product_image_url);
    if (productPath) {
      storagePaths.push(productPath);
    }
  }

  await removeGenerationObjects(storagePaths);

  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("campaign_generations")
    .delete()
    .eq("id", generationId)
    .eq("user_id", userId);

  if (error) {
    logServerError(
      error,
      "campaignGenerationService.deleteCampaignGeneration",
    );
    throw new AppError("Unable to delete generation.", "INTERNAL", 500);
  }
}
