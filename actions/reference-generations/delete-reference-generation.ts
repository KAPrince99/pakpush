"use server";

import { runAction } from "@/lib/actions/run-action";
import { referenceGenerationIdSchema } from "@/schemas/reference/reference-generation.schema";
import { deleteReferenceGeneration } from "@/services/reference-generations";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";

export async function deleteReferenceGenerationAction(
  generationId: string,
): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsedId = referenceGenerationIdSchema.parse(generationId);

    await deleteReferenceGeneration(user.id, parsedId);

    return { id: parsedId };
  }, "deleteReferenceGenerationAction");
}
