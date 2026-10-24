"use server";

import { getImageReferenceGenerationById } from "@/services/image-reference-generations";
import { syncCurrentUser } from "@/services/users/user.service";
import { imageReferenceGenerationIdSchema } from "@/schemas/image-reference/image-reference-generation.schema";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";

export async function getImageReferenceGenerationQuery(
  generationId: string,
): Promise<ImageReferenceGeneration | null> {
  const user = await syncCurrentUser();
  const parsedId = imageReferenceGenerationIdSchema.parse(generationId);

  return getImageReferenceGenerationById(parsedId, user.id);
}
