"use server";

import { modelGenerationIdSchema } from "@/schemas/model-generation/model-generation.schema";
import { getModelGenerationById } from "@/services/model-generations";
import { syncCurrentUser } from "@/services/users/user.service";

export async function getModelGenerationQuery(generationId: string) {
  const user = await syncCurrentUser();
  const parsedId = modelGenerationIdSchema.parse(generationId);
  const generation = await getModelGenerationById(parsedId, user.id);

  if (!generation) {
    throw new Error("Model generation not found.");
  }

  return generation;
}
