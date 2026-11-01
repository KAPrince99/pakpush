"use server";

import { getGenerationMode } from "@/lib/generations/mode";
import { getOnModelGenerationById } from "@/services/on-model-generations";
import { processDummyOnModelGeneration } from "@/services/on-model-generations/dummy-on-model-generation.service";
import { syncCurrentUser } from "@/services/users/user.service";
import { onModelGenerationIdSchema } from "@/schemas/on-model/on-model-generation.schema";
import type { OnModelGeneration } from "@/types/on-model-generation";

const finishingDummyIds = new Set<string>();

export async function getOnModelGenerationQuery(
  generationId: string,
): Promise<OnModelGeneration | null> {
  const user = await syncCurrentUser();
  const parsedId = onModelGenerationIdSchema.parse(generationId);
  const generation = await getOnModelGenerationById(parsedId, user.id);

  if (
    !generation ||
    generation.status !== "processing" ||
    getGenerationMode() !== "dummy" ||
    finishingDummyIds.has(generation.id)
  ) {
    return generation;
  }

  finishingDummyIds.add(generation.id);

  try {
    return await processDummyOnModelGeneration(generation.id);
  } finally {
    finishingDummyIds.delete(generation.id);
  }
}
