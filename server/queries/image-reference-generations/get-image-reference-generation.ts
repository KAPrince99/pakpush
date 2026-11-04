"use server";

import { getImageReferenceGenerationById } from "@/services/image-reference-generations";
import { toImageReferenceGenerationView } from "@/services/image-reference-generations/image-reference-generation-view";
import { syncCurrentUser } from "@/services/users/user.service";
import { imageReferenceGenerationIdSchema } from "@/schemas/image-reference/image-reference-generation.schema";
import type { ImageReferenceGenerationView } from "@/types/image-reference-generation";

export async function getImageReferenceGenerationQuery(
  generationId: string,
): Promise<ImageReferenceGenerationView | null> {
  const user = await syncCurrentUser();
  const parsedId = imageReferenceGenerationIdSchema.parse(generationId);
  const generation = await getImageReferenceGenerationById(parsedId, user.id);
  return generation ? toImageReferenceGenerationView(generation) : null;
}
