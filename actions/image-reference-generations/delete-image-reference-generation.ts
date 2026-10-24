"use server";

import { runAction } from "@/lib/actions/run-action";
import { imageReferenceGenerationIdSchema } from "@/schemas/image-reference/image-reference-generation.schema";
import { deleteImageReferenceGeneration } from "@/services/image-reference-generations";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";

export async function deleteImageReferenceGenerationAction(
  generationId: string,
): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsedId = imageReferenceGenerationIdSchema.parse(generationId);

    await deleteImageReferenceGeneration(user.id, parsedId);

    return { id: parsedId };
  }, "deleteImageReferenceGenerationAction");
}
