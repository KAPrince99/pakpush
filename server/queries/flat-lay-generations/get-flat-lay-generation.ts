"use server";

import { flatLayGenerationIdSchema } from "@/schemas/flat-lay/flat-lay-generation.schema";
import { getFlatLayGenerationById } from "@/services/flat-lay-generations";
import { toFlatLayGenerationView } from "@/services/flat-lay-generations/flat-lay-generation-view";
import { syncCurrentUser } from "@/services/users/user.service";
import type { FlatLayGenerationView } from "@/types/flat-lay-generation";

export async function getFlatLayGenerationQuery(
  generationId: string,
): Promise<FlatLayGenerationView | null> {
  const user = await syncCurrentUser();
  const parsedId = flatLayGenerationIdSchema.parse(generationId);
  const generation = await getFlatLayGenerationById(parsedId, user.id);
  return generation ? toFlatLayGenerationView(generation) : null;
}
