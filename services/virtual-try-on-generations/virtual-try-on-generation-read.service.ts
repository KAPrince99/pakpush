import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AppError, logServerError } from "@/lib/errors";
import { listLibraryVirtualTryOnGenerationsSchema } from "@/schemas/virtual-try-on/virtual-try-on-generation.schema";
import { VIRTUAL_TRY_ON_GENERATION_COLUMNS } from "@/services/virtual-try-on-generations/virtual-try-on-generation-shared";
import type { VirtualTryOnGeneration } from "@/types/virtual-try-on-generation";

export async function getVirtualTryOnGenerationById(
  generationId: string,
  userId?: string,
): Promise<VirtualTryOnGeneration | null> {
  const supabase = createAdminSupabaseClient();

  let query = supabase
    .from("virtual_try_on_generations")
    .select(VIRTUAL_TRY_ON_GENERATION_COLUMNS)
    .eq("id", generationId);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    logServerError(
      error,
      "virtualTryOnGenerationService.getVirtualTryOnGenerationById",
    );
    throw new AppError("Unable to load generation.", "INTERNAL", 500);
  }

  return data;
}

export async function listCompletedVirtualTryOnGenerationsForUser(
  userId: string,
  options: { limit?: number; offset?: number } = {},
): Promise<VirtualTryOnGeneration[]> {
  const { limit, offset } =
    listLibraryVirtualTryOnGenerationsSchema.parse(options);
  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("virtual_try_on_generations")
    .select(VIRTUAL_TRY_ON_GENERATION_COLUMNS)
    .eq("user_id", userId)
    .eq("status", "completed")
    .not("output_url", "is", null)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    logServerError(
      error,
      "virtualTryOnGenerationService.listCompletedVirtualTryOnGenerationsForUser",
    );
    throw new AppError("Unable to load your library.", "INTERNAL", 500);
  }

  return data ?? [];
}

export async function listCompletedVirtualTryOnGenerationsForProjectIds(
  userId: string,
  projectIds: string[],
): Promise<VirtualTryOnGeneration[]> {
  if (projectIds.length === 0) {
    return [];
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("virtual_try_on_generations")
    .select(VIRTUAL_TRY_ON_GENERATION_COLUMNS)
    .eq("user_id", userId)
    .in("project_id", projectIds)
    .eq("status", "completed")
    .not("output_url", "is", null)
    .order("created_at", { ascending: false });

  if (error) {
    logServerError(
      error,
      "virtualTryOnGenerationService.listCompletedVirtualTryOnGenerationsForProjectIds",
    );
    throw new AppError("Unable to load your library.", "INTERNAL", 500);
  }

  return data ?? [];
}
