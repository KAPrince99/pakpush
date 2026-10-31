"use server";

import { getOnModelGenerationById } from "@/services/on-model-generations";
import { syncCurrentUser } from "@/services/users/user.service";
import { onModelGenerationIdSchema } from "@/schemas/on-model/on-model-generation.schema";
import type { OnModelGeneration } from "@/types/on-model-generation";

export async function getOnModelGenerationQuery(
  generationId: string,
): Promise<OnModelGeneration | null> {
  const user = await syncCurrentUser();
  const parsedId = onModelGenerationIdSchema.parse(generationId);

  return getOnModelGenerationById(parsedId, user.id);
}
