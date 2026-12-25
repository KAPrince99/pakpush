import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  attachVirtualTryOnGenerationAssetsSchema,
  type AttachVirtualTryOnGenerationAssetsInput,
} from "@/schemas/virtual-try-on/virtual-try-on-generation.schema";
import {
  VIRTUAL_TRY_ON_GENERATION_COLUMNS,
  nowIso,
} from "@/services/virtual-try-on-generations/virtual-try-on-generation-shared";
import { getVirtualTryOnGenerationById } from "@/services/virtual-try-on-generations/virtual-try-on-generation-read.service";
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
import type {
  VirtualTryOnGeneration,
  VirtualTryOnGenerationErrorCode,
  VirtualTryOnGenerationInsert,
} from "@/types/virtual-try-on-generation";

function hasRequiredAssets(generation: VirtualTryOnGeneration) {
  return Boolean(
    generation.model_image_url &&
      generation.product_ref &&
      generation.product_image_url,
  );
}

export async function updateVirtualTryOnGeneration(
  generationId: string,
  update: {
    status?: VirtualTryOnGeneration["status"];
    stage?: VirtualTryOnGeneration["stage"];
    output_url?: string | null;
    error?: string | null;
    error_code?: VirtualTryOnGenerationErrorCode | null;
    completed_at?: string | null;
  },
): Promise<VirtualTryOnGeneration> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("virtual_try_on_generations")
    .update({
      ...update,
      updated_at: nowIso(),
    })
    .eq("id", generationId)
    .select(VIRTUAL_TRY_ON_GENERATION_COLUMNS)
    .single();

  if (error || !data) {
    logServerError(error, "virtualTryOnGenerationService.updateGeneration");
    throw new AppError("Unable to update generation.", "INTERNAL", 500);
  }

  return data;
}

export async function createVirtualTryOnGeneration(
  userId: string,
  projectId?: string,
  options?: {
    generationNote?: string | null;
  },
): Promise<VirtualTryOnGeneration> {
  if (projectId) {
    const project = await getProjectById(projectId, userId);

    if (!project) {
      throw AppError.notFound("Project not found.");
    }

    if (project.tool !== "virtual_try_on") {
      throw AppError.validation(
        "This project is not a Virtual Try-On project.",
      );
    }
  }

  const supabase = createAdminSupabaseClient();
  const payload: VirtualTryOnGenerationInsert = {
    user_id: userId,
    project_id: projectId ?? null,
    status: "pending",
    stage: "preparing",
    generation_note: options?.generationNote ?? null,
  };

  const { data, error } = await supabase
    .from("virtual_try_on_generations")
    .insert(payload)
    .select(VIRTUAL_TRY_ON_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(
      error,
      "virtualTryOnGenerationService.createVirtualTryOnGeneration",
    );
    throw new AppError("Unable to start generation.", "INTERNAL", 500);
  }

  return data;
}

export async function attachVirtualTryOnGenerationAssets(
  generationId: string,
  input: AttachVirtualTryOnGenerationAssetsInput,
  userId?: string,
): Promise<VirtualTryOnGeneration> {
  const parsed = attachVirtualTryOnGenerationAssetsSchema.parse(input);
  const existing = await getVirtualTryOnGenerationById(generationId, userId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("virtual_try_on_generations")
    .update({
      model_source: parsed.modelSource,
      model_ref: parsed.modelRef,
      model_image_url: parsed.modelImageUrl,
      product_source: parsed.productSource,
      product_ref: parsed.productRef,
      product_image_url: parsed.productImageUrl,
      clothing_image_url: parsed.clothingImageUrl ?? null,
      error: null,
      error_code: null,
      updated_at: nowIso(),
    })
    .eq("id", generationId)
    .select(VIRTUAL_TRY_ON_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(
      error,
      "virtualTryOnGenerationService.attachVirtualTryOnGenerationAssets",
    );
    throw new AppError("Unable to attach generation assets.", "INTERNAL", 500);
  }

  return data;
}

export async function markVirtualTryOnGenerationGenerating(
  generationId: string,
): Promise<VirtualTryOnGeneration> {
  const existing = await getVirtualTryOnGenerationById(generationId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  if (!hasRequiredAssets(existing)) {
    throw AppError.validation("A model and glasses are required.");
  }

  return updateVirtualTryOnGeneration(generationId, {
    status: "processing",
    stage: "generating",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

export async function markVirtualTryOnGenerationSaving(
  generationId: string,
): Promise<VirtualTryOnGeneration> {
  return updateVirtualTryOnGeneration(generationId, {
    status: "processing",
    stage: "saving",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

export async function markVirtualTryOnGenerationCompleted(
  generationId: string,
  outputUrl: string,
): Promise<VirtualTryOnGeneration> {
  const timestamp = nowIso();

  const generation = await updateVirtualTryOnGeneration(generationId, {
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
    tool: "virtual_try_on",
    generationId: generation.id,
    imageSlot: "output",
  });
  try {
    await releaseGenerationReservation({
      userId: generation.user_id,
      tool: "virtual_try_on",
      generationId: generation.id,
    });
  } catch (error) {
    logServerError(
      error,
      "virtualTryOnGenerationService.releaseAfterComplete",
    );
  }

  return generation;
}

export async function markVirtualTryOnGenerationFailed(
  generationId: string,
  errorMessage: string,
  errorCode: VirtualTryOnGenerationErrorCode,
  outputUrl?: string | null,
): Promise<VirtualTryOnGeneration> {
  const timestamp = nowIso();

  const generation = await updateVirtualTryOnGeneration(generationId, {
    status: "failed",
    error: errorMessage,
    error_code: errorCode,
    ...(outputUrl !== undefined ? { output_url: outputUrl } : {}),
    completed_at: timestamp,
  });

  try {
    await releaseGenerationReservation({
      userId: generation.user_id,
      tool: "virtual_try_on",
      generationId: generation.id,
    });
  } catch (error) {
    logServerError(error, "virtualTryOnGenerationService.releaseAfterFail");
  }

  return generation;
}

export async function retryVirtualTryOnGeneration(
  userId: string,
  generationId: string,
): Promise<VirtualTryOnGeneration> {
  const existing = await getVirtualTryOnGenerationById(generationId, userId);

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
    return markVirtualTryOnGenerationCompleted(
      existing.id,
      existing.output_url,
    );
  }

  const billingPlan = await getUserPlan(userId);
  await reserveCreditsForGeneration({
    userId,
    tool: "virtual_try_on",
    generationId,
    amount: creditsPerImage("virtual_try_on"),
    billingPlan,
  });

  return updateVirtualTryOnGeneration(generationId, {
    status: "processing",
    stage: "generating",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

function collectStoredPaths(generation: VirtualTryOnGeneration) {
  const urls = [generation.output_url, generation.clothing_image_url];

  if (generation.model_source === "upload") {
    urls.push(generation.model_image_url);
  }

  if (generation.product_source === "upload") {
    urls.push(generation.product_image_url);
  }

  return urls.flatMap((url) => {
    if (!url) {
      return [];
    }

    const path = generationOwnedStoragePath(url);
    return path ? [path] : [];
  });
}

export async function deleteVirtualTryOnGeneration(
  userId: string,
  generationId: string,
): Promise<void> {
  const existing = await getVirtualTryOnGenerationById(generationId, userId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  await removeGenerationObjects(collectStoredPaths(existing));

  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("virtual_try_on_generations")
    .delete()
    .eq("id", generationId)
    .eq("user_id", userId);

  if (error) {
    logServerError(
      error,
      "virtualTryOnGenerationService.deleteVirtualTryOnGeneration",
    );
    throw new AppError("Unable to delete generation.", "INTERNAL", 500);
  }
}
