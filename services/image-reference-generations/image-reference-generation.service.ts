import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import {
  attachImageReferenceGenerationAssetsSchema,
  listLibraryImageReferenceGenerationsSchema,
  type AttachImageReferenceGenerationAssetsInput,
} from "@/schemas/image-reference/image-reference-generation.schema";
import { getProjectById } from "@/services/projects";
import {
  getGenerationStoragePath,
  removeGenerationObjects,
} from "@/services/storage";
import type {
  ImageReferenceGeneration,
  ImageReferenceGenerationErrorCode,
  ImageReferenceGenerationInsert,
} from "@/types/image-reference-generation";

const IMAGE_REFERENCE_GENERATION_COLUMNS =
  "id, user_id, project_id, reference_image_url, model_ref, model_source, model_image_url, top_front_url, top_back_url, bottom_front_url, bottom_back_url, status, stage, output_url, error, error_code, created_at, updated_at, completed_at";

function nowIso() {
  return new Date().toISOString();
}

function hasRequiredAssets(generation: ImageReferenceGeneration) {
  return Boolean(
    generation.reference_image_url &&
      (generation.top_front_url || generation.bottom_front_url),
  );
}

export async function createImageReferenceGeneration(
  userId: string,
  projectId?: string,
): Promise<ImageReferenceGeneration> {
  if (projectId) {
    const project = await getProjectById(projectId, userId);

    if (!project) {
      throw AppError.notFound("Project not found.");
    }

    if (project.tool !== "image_reference") {
      throw AppError.validation("This project is not an Image Reference project.");
    }
  }

  const supabase = createAdminSupabaseClient();
  const payload: ImageReferenceGenerationInsert = {
    user_id: userId,
    project_id: projectId ?? null,
    status: "pending",
    stage: "preparing",
  };

  const { data, error } = await supabase
    .from("image_reference_generations")
    .insert(payload)
    .select(IMAGE_REFERENCE_GENERATION_COLUMNS)
    .single();

  if (error) {
    logServerError(error, "imageReferenceGenerationService.createImageReferenceGeneration");
    throw new AppError("Unable to start generation.", "INTERNAL", 500);
  }

  return data;
}

export async function getImageReferenceGenerationById(
  generationId: string,
  userId?: string,
): Promise<ImageReferenceGeneration | null> {
  const supabase = createAdminSupabaseClient();

  let query = supabase
    .from("image_reference_generations")
    .select(IMAGE_REFERENCE_GENERATION_COLUMNS)
    .eq("id", generationId);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    logServerError(error, "imageReferenceGenerationService.getImageReferenceGenerationById");
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  return data;
}

export async function listCompletedImageReferenceGenerationsForUser(
  userId: string,
  options: { limit?: number; offset?: number } = {},
): Promise<ImageReferenceGeneration[]> {
  const { limit, offset } = listLibraryImageReferenceGenerationsSchema.parse(options);
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("image_reference_generations")
    .select(IMAGE_REFERENCE_GENERATION_COLUMNS)
    .eq("user_id", userId)
    .eq("status", "completed")
    .not("output_url", "is", null)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    logServerError(
      error,
      "imageReferenceGenerationService.listCompletedImageReferenceGenerationsForUser",
    );
    throw new AppError("Unable to load your library.", "INTERNAL", 500);
  }

  return data ?? [];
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

  return updateGeneration(generationId, {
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
  return updateGeneration(generationId, {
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

  return updateGeneration(generationId, {
    status: "completed",
    stage: "saving",
    output_url: outputUrl,
    error: null,
    error_code: null,
    completed_at: timestamp,
  });
}

export async function markImageReferenceGenerationFailed(
  generationId: string,
  errorMessage: string,
  errorCode: ImageReferenceGenerationErrorCode,
  outputUrl?: string | null,
): Promise<ImageReferenceGeneration> {
  const timestamp = nowIso();

  return updateGeneration(generationId, {
    status: "failed",
    error: errorMessage,
    error_code: errorCode,
    ...(outputUrl !== undefined ? { output_url: outputUrl } : {}),
    completed_at: timestamp,
  });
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
    return markImageReferenceGenerationCompleted(existing.id, existing.output_url);
  }

  return updateGeneration(generationId, {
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

    const path = getGenerationStoragePath(url);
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
    logServerError(error, "imageReferenceGenerationService.deleteImageReferenceGeneration");
    throw new AppError("Unable to delete generation.", "INTERNAL", 500);
  }
}

async function updateGeneration(
  generationId: string,
  update: ImageReferenceGenerationUpdatePayload,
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

  if (error) {
    logServerError(error, "imageReferenceGenerationService.updateGeneration");
    throw new AppError("Unable to update generation.", "INTERNAL", 500);
  }

  return data;
}

type ImageReferenceGenerationUpdatePayload = {
  status?: ImageReferenceGeneration["status"];
  stage?: ImageReferenceGeneration["stage"];
  output_url?: string | null;
  error?: string | null;
  error_code?: ImageReferenceGenerationErrorCode | null;
  completed_at?: string | null;
};
