"use server";

import { getVirtualTryOnGenerationById } from "@/services/virtual-try-on-generations";
import { toVirtualTryOnGenerationView } from "@/services/virtual-try-on-generations/virtual-try-on-generation-view";
import { syncCurrentUser } from "@/services/users/user.service";
import { virtualTryOnGenerationIdSchema } from "@/schemas/virtual-try-on/virtual-try-on-generation.schema";
import type { VirtualTryOnGenerationView } from "@/types/virtual-try-on-generation";

export async function getVirtualTryOnGenerationQuery(
  generationId: string,
): Promise<VirtualTryOnGenerationView | null> {
  const user = await syncCurrentUser();
  const parsedId = virtualTryOnGenerationIdSchema.parse(generationId);
  const generation = await getVirtualTryOnGenerationById(parsedId, user.id);
  return generation ? toVirtualTryOnGenerationView(generation) : null;
}
