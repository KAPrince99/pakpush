"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { createOnModelGenerationActionInputSchema } from "@/schemas/on-model/on-model-generation.schema";
import { createOnModelGenerationForUser } from "@/services/on-model-generations/create-on-model-generation.service";
import { syncCurrentUser } from "@/services/users/user.service";
import type { OnModelGenerationView } from "@/types/on-model-generation";

export async function createOnModelGenerationAction(
  input: unknown,
): Promise<ActionResult<OnModelGenerationView>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = createOnModelGenerationActionInputSchema.parse(input);
    return createOnModelGenerationForUser(user.id, parsed);
  }, "createOnModelGenerationAction");
}
