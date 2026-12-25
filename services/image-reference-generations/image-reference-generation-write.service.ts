import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  attachImageReferenceGenerationAssetsSchema,
  type AttachImageReferenceGenerationAssetsInput,
} from "@/schemas/image-reference/image-reference-generation.schema";
import {
  IMAGE_REFERENCE_GENERATION_COLUMNS,
  nowIso,
} from "@/services/image-reference-generations/image-reference-generation-shared";
import { getImageReferenceGenerationById } from "@/services/image-reference-generations/image-reference-generation-read.service";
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
  ImageReferenceGeneration,
  ImageReferenceGenerationErrorCode,
  ImageReferenceGenerationInsert,
} from "@/types/image-reference-generation";

function hasRequiredAssets(generation: ImageReferenceGeneration) {
  return Boolean(
    generation.reference_image_url &&
      (generation.top_front_url || generation.bottom_front_url),
  );
}

export async function updateImageReferenceGeneration(
  generationId: string,
  update: {
    status?: ImageReferenceGeneration["status"];
    stage?: ImageReferenceGeneration["stage"];
    output_url?: string | null;
    error?: string | null;
    error_code?: ImageReferenceGenerationErrorCode | null;
    completed_at?: string | null;
  },
): Promise<ImageReferenceGeneration> {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("image_reference_generations")
    .update({
      ...update,
      updated_at: nowIso(),
    })
    .eq("id", generationId)
    .select(IMAGE_REFERENCE_GENERATION_COLUMNS)
    .single();

  if (error || !data) {
    logServerError(error, "imageReferenceGenerationService.updateGeneration");
    throw new AppError("Unable to update generation.", "INTERNAL", 500);
  }

  return data;
}

export async function createImageReferenceGeneration(
  userId: string,
  projectId?: string,
  options?: {
    generationNote?: string | null;
  },
): Promise<ImageReferenceGeneration> {
  if (projectId) {
    const project = await getProjectById(projectId, userId);

    if (!project) {
      throw AppError.notFound("Project not found.");
    }

    if (project.tool !== "image_reference") {
      throw AppError.validation(
        "This project is not an Image Reference project.",
      );
    }
  }

  const supabase = createAdminSupabaseClient();
  const payload: ImageReferenceGenerationInsert = {
    user_id: userId,
    project_id: projectId ?? null,
    status: "pending",
    stage: "preparing",
    generation_note: options?.generationNote ?? null,
  };

  const { data, error } = await supabase
    .from("image_reference_generations")
    .insert(payload)
    .select(IMAGE_REFERENCE_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(
      error,
      "imageReferenceGenerationService.createImageReferenceGeneration",
    );
    throw new AppError("Unable to start generation.", "INTERNAL", 500);
  }

  return data;
}

export async function attachImageReferenceGenerationAssets(
  generationId: string,
  input: AttachImageReferenceGenerationAssetsInput,
  userId?: string,
): Promise<ImageReferenceGeneration> {
  const parsed = attachImageReferenceGenerationAssetsSchema.parse(input);
  const existing = await getImageReferenceGenerationById(generationId, userId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("image_reference_generations")
    .update({
      reference_image_url: parsed.referenceImageUrl,
      model_source: parsed.modelSource ?? null,
      model_ref: parsed.modelRef ?? null,
      model_image_url: parsed.modelImageUrl ?? null,
      top_front_url: parsed.topFrontUrl ?? null,
      top_back_url: parsed.topBackUrl ?? null,
      bottom_front_url: parsed.bottomFrontUrl ?? null,
      bottom_back_url: parsed.bottomBackUrl ?? null,
      error: null,
      error_code: null,
      updated_at: nowIso(),
    })
    .eq("id", generationId)
    .select(IMAGE_REFERENCE_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(
      error,
      "imageReferenceGenerationService.attachImageReferenceGenerationAssets",
    );
    throw new AppError("Unable to attach generation assets.", "INTERNAL", 500);
  }

  return data;
}

export async function markImageReferenceGenerationGenerating(
  generationId: string,
): Promise<ImageReferenceGeneration> {
  const existing = await getImageReferenceGenerationById(generationId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  if (!hasRequiredAssets(existing)) {
    throw AppError.validation(
      "A reference photo and a confirmed top or bottom are required.",
    );
  }

  return updateImageReferenceGeneration(generationId, {
    status: "processing",
    stage: "generating",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

export async function markImageReferenceGenerationSaving(
  generationId: string,
): Promise<ImageReferenceGeneration> {
  return updateImageReferenceGeneration(generationId, {
    status: "processing",
    stage: "saving",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

export async function markImageReferenceGenerationCompleted(
  generationId: string,
  outputUrl: string,
): Promise<ImageReferenceGeneration> {
  const timestamp = nowIso();

  const generation = await updateImageReferenceGeneration(generationId, {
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
    tool: "image_reference",
    generationId: generation.id,
    imageSlot: "output",
  });
  try {
    await releaseGenerationReservation({
      userId: generation.user_id,
      tool: "image_reference",
      generationId: generation.id,
    });
  } catch (error) {
    logServerError(
      error,
      "imageReferenceGenerationService.releaseAfterComplete",
    );
  }

  return generation;
}

export async function markImageReferenceGenerationFailed(
  generationId: string,
  errorMessage: string,
  errorCode: ImageReferenceGenerationErrorCode,
  outputUrl?: string | null,
): Promise<ImageReferenceGeneration> {
  const timestamp = nowIso();

  const generation = await updateImageReferenceGeneration(generationId, {
    status: "failed",
    error: errorMessage,
    error_code: errorCode,
    ...(outputUrl !== undefined ? { output_url: outputUrl } : {}),
    completed_at: timestamp,
  });

  try {
    await releaseGenerationReservation({
      userId: generation.user_id,
      tool: "image_reference",
      generationId: generation.id,
    });
  } catch (error) {
    logServerError(error, "imageReferenceGenerationService.releaseAfterFail");
  }

  return generation;
}

export async function retryImageReferenceGeneration(
  userId: string,
  generationId: string,
): Promise<ImageReferenceGeneration> {
  const existing = await getImageReferenceGenerationById(generationId, userId);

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
    return markImageReferenceGenerationCompleted(
      existing.id,
      existing.output_url,
    );
  }

  const billingPlan = await getUserPlan(userId);
  await reserveCreditsForGeneration({
    userId,
    tool: "image_reference",
    generationId,
    amount: creditsPerImage("image_reference"),
    billingPlan,
  });

  return updateImageReferenceGeneration(generationId, {
    status: "processing",
    stage: "generating",
    error: null,
    error_code: null,
    completed_at: null,
  });
}

function collectStoredPaths(generation: ImageReferenceGeneration) {
  const urls = [
    generation.output_url,
    generation.reference_image_url,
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

    const path = generationOwnedStoragePath(url);
    return path ? [path] : [];
  });
}

export async function deleteImageReferenceGeneration(
  userId: string,
  generationId: string,
): Promise<void> {
  const existing = await getImageReferenceGenerationById(generationId, userId);

  if (!existing) {
    throw AppError.notFound("Generation not found.");
  }

  await removeGenerationObjects(collectStoredPaths(existing));

  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("image_reference_generations")
    .delete()
    .eq("id", generationId)
    .eq("user_id", userId);

  if (error) {
    logServerError(
      error,
      "imageReferenceGenerationService.deleteImageReferenceGeneration",
    );
    throw new AppError("Unable to delete generation.", "INTERNAL", 500);
  }
}
