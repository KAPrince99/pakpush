"use server";

import { runAction } from "@/lib/actions/run-action";
import { flatLayGenerationIdSchema } from "@/schemas/flat-lay/flat-lay-generation.schema";
import { deleteFlatLayGeneration } from "@/services/flat-lay-generations";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";

export async function deleteFlatLayGenerationAction(
  generationId: string,
): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsedId = flatLayGenerationIdSchema.parse(generationId);

    await deleteFlatLayGeneration(user.id, parsedId);

    return { id: parsedId };
  }, "deleteFlatLayGenerationAction");
}
