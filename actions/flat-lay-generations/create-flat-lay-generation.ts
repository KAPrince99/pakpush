"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { createFlatLayGenerationActionInputSchema } from "@/schemas/flat-lay/flat-lay-generation.schema";
import { createFlatLayGenerationForUser } from "@/services/flat-lay-generations/create-flat-lay-generation.service";
import { syncCurrentUser } from "@/services/users/user.service";
import type { FlatLayGenerationView } from "@/types/flat-lay-generation";

export async function createFlatLayGenerationAction(
  input: unknown,
): Promise<ActionResult<FlatLayGenerationView>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = createFlatLayGenerationActionInputSchema.parse(input);
    return createFlatLayGenerationForUser(user.id, parsed);
  }, "createFlatLayGenerationAction");
}
