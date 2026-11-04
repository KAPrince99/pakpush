"use server";

import { getOnModelGenerationById } from "@/services/on-model-generations";
import { toOnModelGenerationView } from "@/services/on-model-generations/on-model-generation-view";
import { syncCurrentUser } from "@/services/users/user.service";
import { onModelGenerationIdSchema } from "@/schemas/on-model/on-model-generation.schema";
import type { OnModelGenerationView } from "@/types/on-model-generation";

export async function getOnModelGenerationQuery(
  generationId: string,
): Promise<OnModelGenerationView | null> {
  const user = await syncCurrentUser();
  const parsedId = onModelGenerationIdSchema.parse(generationId);
  const generation = await getOnModelGenerationById(parsedId, user.id);
  return generation ? toOnModelGenerationView(generation) : null;
}
