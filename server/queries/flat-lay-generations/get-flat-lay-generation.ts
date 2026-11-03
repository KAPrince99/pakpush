"use server";

import { flatLayGenerationIdSchema } from "@/schemas/flat-lay/flat-lay-generation.schema";
import { getFlatLayGenerationById } from "@/services/flat-lay-generations";
import { syncCurrentUser } from "@/services/users/user.service";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";

export async function getFlatLayGenerationQuery(
  generationId: string,
): Promise<FlatLayGeneration | null> {
  const user = await syncCurrentUser();
  const parsedId = flatLayGenerationIdSchema.parse(generationId);

  return getFlatLayGenerationById(parsedId, user.id);
}
