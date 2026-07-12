"use server";

import { runAction } from "@/lib/actions/run-action";
import { modelGenerationIdSchema } from "@/schemas/model-generation/model-generation.schema";
import { deleteModelGeneration } from "@/services/model-generations";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";

export async function deleteModelGenerationAction(
  generationId: string,
): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsedId = modelGenerationIdSchema.parse(generationId);

    await deleteModelGeneration(user.id, parsedId);

    return { id: parsedId };
  }, "deleteModelGenerationAction");
}
