"use server";

import { getReferenceGenerationById } from "@/services/reference-generations";
import { syncCurrentUser } from "@/services/users/user.service";
import { referenceGenerationIdSchema } from "@/schemas/reference/reference-generation.schema";
import type { ReferenceGeneration } from "@/types/reference-generation";

export async function getReferenceGenerationQuery(
  generationId: string,
): Promise<ReferenceGeneration | null> {
  const user = await syncCurrentUser();
  const parsedId = referenceGenerationIdSchema.parse(generationId);

  return getReferenceGenerationById(parsedId, user.id);
}
