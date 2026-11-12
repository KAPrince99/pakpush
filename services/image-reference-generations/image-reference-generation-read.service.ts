import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import { listLibraryImageReferenceGenerationsSchema } from "@/schemas/image-reference/image-reference-generation.schema";
import { IMAGE_REFERENCE_GENERATION_COLUMNS } from "@/services/image-reference-generations/image-reference-generation-shared";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";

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
    logServerError(
      error,
      "imageReferenceGenerationService.getImageReferenceGenerationById",
    );
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  return data;
}

/** Completed Image Reference rows whose output_url is in the list. */
export async function getCompletedImageReferenceGenerationsByOutputUrls(
  userId: string,
  outputUrls: readonly string[],
): Promise<ImageReferenceGeneration[]> {
  const urls = [...new Set(outputUrls.map((url) => url.trim()).filter(Boolean))];
  if (urls.length === 0) {
    return [];
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("image_reference_generations")
    .select(IMAGE_REFERENCE_GENERATION_COLUMNS)
    .eq("user_id", userId)
    .eq("status", "completed")
    .in("output_url", urls);

  if (error) {
    logServerError(
      error,
      "imageReferenceGenerationService.getCompletedImageReferenceGenerationsByOutputUrls",
    );
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  return data ?? [];
}

export async function listCompletedImageReferenceGenerationsForUser(
  userId: string,
  options: { limit?: number; offset?: number } = {},
): Promise<ImageReferenceGeneration[]> {
  const { limit, offset } =
    listLibraryImageReferenceGenerationsSchema.parse(options);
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

export async function listCompletedImageReferenceGenerationsForProjectIds(
  userId: string,
  projectIds: string[],
): Promise<ImageReferenceGeneration[]> {
  if (projectIds.length === 0) {
    return [];
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("image_reference_generations")
    .select(IMAGE_REFERENCE_GENERATION_COLUMNS)
    .eq("user_id", userId)
    .in("project_id", projectIds)
    .eq("status", "completed")
    .not("output_url", "is", null)
    .order("created_at", { ascending: false });

  if (error) {
    logServerError(
      error,
      "imageReferenceGenerationService.listCompletedImageReferenceGenerationsForProjectIds",
    );
    throw new AppError("Unable to load your library.", "INTERNAL", 500);
  }

  return data ?? [];
}
