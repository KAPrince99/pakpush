"use server";

import { generationIdSchema } from "@/schemas/generations/generation.schema";
import { getGenerationById } from "@/services/generations";
import { syncCurrentUser } from "@/services/users/user.service";

export async function getGenerationQuery(generationId: string) {
  const user = await syncCurrentUser();
  const parsedId = generationIdSchema.parse(generationId);
  const generation = await getGenerationById(parsedId, user.id);

  if (!generation) {
    throw new Error("Generation not found.");
  }

  return generation;
}
