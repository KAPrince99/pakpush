"use server";

import { runAction } from "@/lib/actions/run-action";
import { onModelGenerationIdSchema } from "@/schemas/on-model/on-model-generation.schema";
import { deleteOnModelGeneration } from "@/services/on-model-generations";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";

export async function deleteOnModelGenerationAction(
  generationId: string,
): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsedId = onModelGenerationIdSchema.parse(generationId);

    await deleteOnModelGeneration(user.id, parsedId);

    return { id: parsedId };
  }, "deleteOnModelGenerationAction");
}
