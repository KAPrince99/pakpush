"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { createImageReferenceGenerationActionInputSchema } from "@/schemas/image-reference/image-reference-generation.schema";
import { createImageReferenceGenerationForUser } from "@/services/image-reference-generations/create-image-reference-generation.service";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ImageReferenceGenerationView } from "@/types/image-reference-generation";

export async function createImageReferenceGenerationAction(
  input: unknown,
): Promise<ActionResult<ImageReferenceGenerationView>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = createImageReferenceGenerationActionInputSchema.parse(input);
    return createImageReferenceGenerationForUser(user.id, parsed);
  }, "createImageReferenceGenerationAction");
}
