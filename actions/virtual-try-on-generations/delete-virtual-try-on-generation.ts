"use server";

import { runAction } from "@/lib/actions/run-action";
import { virtualTryOnGenerationIdSchema } from "@/schemas/virtual-try-on/virtual-try-on-generation.schema";
import { deleteVirtualTryOnGeneration } from "@/services/virtual-try-on-generations";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";

export async function deleteVirtualTryOnGenerationAction(
  generationId: string,
): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsedId = virtualTryOnGenerationIdSchema.parse(generationId);

    await deleteVirtualTryOnGeneration(user.id, parsedId);

    return { id: parsedId };
  }, "deleteVirtualTryOnGenerationAction");
}
