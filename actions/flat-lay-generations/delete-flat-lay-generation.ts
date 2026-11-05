"use server";

import { runAction } from "@/lib/actions/run-action";
import { flatLayGenerationIdSchema } from "@/schemas/flat-lay/flat-lay-generation.schema";
import { deleteFlatLayGeneration } from "@/services/flat-lay-generations";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";

export async function deleteFlatLayGenerationAction(
  generationId: string,
): Promise<
  ActionResult<{ id: string; batchId: string | null; deletedIds: string[] }>
> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsedId = flatLayGenerationIdSchema.parse(generationId);

    return deleteFlatLayGeneration(user.id, parsedId);
  }, "deleteFlatLayGenerationAction");
}
