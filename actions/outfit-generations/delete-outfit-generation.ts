"use server";

import { runAction } from "@/lib/actions/run-action";
import { outfitGenerationIdSchema } from "@/schemas/outfit/outfit-generation.schema";
import { deleteOutfitGeneration } from "@/services/outfit-generations";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";

export async function deleteOutfitGenerationAction(
  generationId: string,
): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsedId = outfitGenerationIdSchema.parse(generationId);

    await deleteOutfitGeneration(user.id, parsedId);

    return { id: parsedId };
  }, "deleteOutfitGenerationAction");
}
