"use server";

import { getOutfitGenerationById } from "@/services/outfit-generations";
import { syncCurrentUser } from "@/services/users/user.service";
import { outfitGenerationIdSchema } from "@/schemas/outfit/outfit-generation.schema";
import type { OutfitGeneration } from "@/types/outfit-generation";

export async function getOutfitGenerationQuery(
  generationId: string,
): Promise<OutfitGeneration | null> {
  const user = await syncCurrentUser();
  const parsedId = outfitGenerationIdSchema.parse(generationId);

  return getOutfitGenerationById(parsedId, user.id);
}
