"use server";

import { runAction } from "@/lib/actions/run-action";
import { generationIdSchema } from "@/schemas/generations/generation.schema";
import { deleteGeneration } from "@/services/generations";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";

export async function deleteGenerationAction(
  generationId: string,
): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsedId = generationIdSchema.parse(generationId);

    await deleteGeneration(user.id, parsedId);

    return { id: parsedId };
  }, "deleteGenerationAction");
}
