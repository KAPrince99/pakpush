"use server";

import { runAction } from "@/lib/actions/run-action";
import { AppError } from "@/lib/errors";
import { applyCvIdSchema } from "@/schemas/apply-ai/cv.schema";
import { deleteApplyCvForUser } from "@/services/apply-ai";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";

export async function deleteApplyCvAction(
  id: string,
): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = applyCvIdSchema.safeParse(id);

    if (!parsed.success) {
      throw AppError.validation("That CV is not in your list.");
    }

    await deleteApplyCvForUser(user.id, parsed.data);

    return { id: parsed.data };
  }, "deleteApplyCvAction");
}
