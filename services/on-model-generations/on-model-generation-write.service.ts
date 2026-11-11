import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  attachOnModelGenerationAssetsSchema,
  type AttachOnModelGenerationAssetsInput,
} from "@/schemas/on-model/on-model-generation.schema";
import { hasOnModelGenerationGarmentUrls } from "@/features/on-model/garment-ready";
import { isOnModelGenerationReady } from "@/services/on-model-generations/generation-plan";
import {
  ON_MODEL_ACTIVE_GENERATION_MESSAGE,
  ON_MODEL_MAX_ACTIVE_PER_USER,
} from "@/services/on-model-generations/limits";
import {
  ON_MODEL_GENERATION_COLUMNS,
  nowIso,
} from "@/services/on-model-generations/on-model-generation-shared";
import { getOnModelGenerationById } from "@/services/on-model-generations/on-model-generation-read.service";
import { getProjectById, touchProjectUpdatedAt } from "@/services/projects";
import {
  getGenerationStoragePath,
  removeGenerationObjects,
} from "@/services/storage";
import {
  getUserPlan,
  releaseGenerationReservation,
  reserveCreditsForGeneration,
  settleGenerationSlot,
} from "@/services/usage";
import {
  creditsPerImage,
  estimateOnModelCredits,
} from "@/features/usage/credit-costs";
import type {
  OnModelGeneration,
  OnModelGenerationErrorCode,
  OnModelGenerationInsert,
} from "@/types/on-model-generation";

function hasRequiredAssets(generation: OnModelGeneration) {
  return Boolean(
    generation.model_image_url && hasOnModelGenerationGarmentUrls(generation),
  );
}

export function assertOnModelGenerationHasAssets(generation: OnModelGeneration) {
  if (!hasRequiredAssets(generation)) {
    throw AppError.validation(
      "A model and at least one garment photo are required.",
    );
  }
}

export async function updateOnModelGeneration(
  generationId: string,
  update: {
    status?: OnModelGeneration["status"];
    stage?: OnModelGeneration["stage"];
    output_url?: string | null;
    output_back_url?: string | null;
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

export async function assertUserCanStartOnModelGeneration(userId: string) {
  const supabase = createAdminSupabaseClient();
  const { count, error } = await supabase
    .from("on_model_generations")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("status", "processing");

  if (error) {
    logServerError(error, "onModelGenerationService.countActive");
    throw new AppError("Unable to start generation.", "INTERNAL", 500);
  }

  if ((count ?? 0) >= ON_MODEL_MAX_ACTIVE_PER_USER) {
    throw AppError.validation(ON_MODEL_ACTIVE_GENERATION_MESSAGE);
  }
}

export async function createOnModelGeneration(
  userId: string,
  projectId?: string,
  outputChoice: OnModelGeneration["output_choice"] = "front",
  options?: {
    generationNote?: string | null;
    backgroundPreset?: string | null;
    backgroundSceneId?: string | null;
  },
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

  await assertUserCanStartOnModelGeneration(userId);

  const supabase = createAdminSupabaseClient();
  const payload: OnModelGenerationInsert = {
    user_id: userId,
    project_id: projectId ?? null,
    status: "pending",
    stage: "preparing",
    output_choice: outputChoice,
    generation_note: options?.generationNote ?? null,
    background_preset: options?.backgroundSceneId
      ? null
      : (options?.backgroundPreset ?? null),
    background_scene_id: options?.backgroundSceneId ?? null,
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
      top_front_url: parsed.topFrontUrl ?? null,
      top_back_url: parsed.topBackUrl ?? null,
      bottom_front_url: parsed.bottomFrontUrl ?? null,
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

export async function markOnModelGenerationQueued(
  generationId: string,
): Promise<OnModelGeneration> {
  const existing = await getOnModelGenerationById(generationId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  assertOnModelGenerationHasAssets(existing);

  return updateOnModelGeneration(generationId, {
    status: "processing",
    stage: "preparing",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

export async function markOnModelGenerationGenerating(
  generationId: string,
): Promise<OnModelGeneration> {
  const existing = await getOnModelGenerationById(generationId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  assertOnModelGenerationHasAssets(existing);

  return updateOnModelGeneration(generationId, {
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
  return updateOnModelGeneration(generationId, {
    status: "processing",
    stage: "saving",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

export async function saveOnModelGenerationOutputUrl(
  generationId: string,
  view: "front" | "back",
  outputUrl: string,
): Promise<OnModelGeneration> {
  const generation = await updateOnModelGeneration(generationId, {
    status: "processing",
    stage: "generating",
    error: null,
    error_code: null,
    completed_at: null,
    ...(view === "front"
      ? { output_url: outputUrl }
      : { output_back_url: outputUrl }),
  });

  await settleGenerationSlot({
    userId: generation.user_id,
    tool: "on_model",
    generationId: generation.id,
    imageSlot: view,
  });

  return generation;
}

export async function markOnModelGenerationCompleted(
  generationId: string,
  outputUrl: string,
  outputBackUrl?: string | null,
): Promise<OnModelGeneration> {
  const generation = await updateOnModelGeneration(generationId, {
    status: "completed",
    stage: "saving",
    output_url: outputUrl,
    ...(outputBackUrl !== undefined ? { output_back_url: outputBackUrl } : {}),
    error: null,
    error_code: null,
    completed_at: nowIso(),
  });

  if (generation.project_id) {
    await touchProjectUpdatedAt(generation.project_id);
  }

  await settleGenerationSlot({
    userId: generation.user_id,
    tool: "on_model",
    generationId: generation.id,
    imageSlot: "front",
  });

  const backUrl =
    outputBackUrl !== undefined ? outputBackUrl : generation.output_back_url;
  if (generation.output_choice === "front_and_back" && backUrl) {
    await settleGenerationSlot({
      userId: generation.user_id,
      tool: "on_model",
      generationId: generation.id,
      imageSlot: "back",
    });
  }

  try {
    await releaseGenerationReservation({
      userId: generation.user_id,
      tool: "on_model",
      generationId: generation.id,
    });
  } catch (error) {
    logServerError(error, "onModelGenerationService.releaseAfterComplete");
  }

  return generation;
}

export async function markOnModelGenerationFailed(
  generationId: string,
  errorMessage: string,
  errorCode: OnModelGenerationErrorCode,
  outputUrl?: string | null,
  outputBackUrl?: string | null,
): Promise<OnModelGeneration> {
  const generation = await updateOnModelGeneration(generationId, {
    status: "failed",
    error: errorMessage,
    error_code: errorCode,
    ...(outputUrl !== undefined ? { output_url: outputUrl } : {}),
    ...(outputBackUrl !== undefined ? { output_back_url: outputBackUrl } : {}),
    completed_at: nowIso(),
  });

  try {
    await releaseGenerationReservation({
      userId: generation.user_id,
      tool: "on_model",
      generationId: generation.id,
    });
  } catch (error) {
    logServerError(error, "onModelGenerationService.releaseAfterFail");
  }

  return generation;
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

  if (
    existing.error_code === "save" &&
    existing.output_url &&
    isOnModelGenerationReady(existing)
  ) {
    return markOnModelGenerationCompleted(
      existing.id,
      existing.output_url,
      existing.output_choice === "front_and_back"
        ? existing.output_back_url
        : undefined,
    );
  }

  const remainingImages =
    (existing.output_url ? 0 : 1) +
    (existing.output_choice === "front_and_back" && !existing.output_back_url
      ? 1
      : 0);
  const perImage = creditsPerImage("on_model");
  const reserveAmount =
    remainingImages > 0
      ? remainingImages * perImage
      : estimateOnModelCredits(existing.output_choice);

  await assertUserCanStartOnModelGeneration(userId);

  const billingPlan = await getUserPlan(userId);
  await reserveCreditsForGeneration({
    userId,
    tool: "on_model",
    generationId,
    amount: reserveAmount,
    billingPlan,
  });

  return updateOnModelGeneration(generationId, {
    status: "processing",
    stage: "preparing",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

function collectStoredPaths(generation: OnModelGeneration) {
  const urls = [
    generation.output_url,
    generation.output_back_url,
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
