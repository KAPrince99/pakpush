"use server";

import { runAction } from "@/lib/actions/run-action";
import { AppError } from "@/lib/errors";
import {
  saveApplyProfileSchema,
  type ApplyProfileFormValues,
} from "@/schemas/apply-ai/profile.schema";
import { saveApplyProfileForUser } from "@/services/apply-ai";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";
import type { ApplyProfile } from "@/types/apply-ai";

export async function saveApplyProfileAction(
  input: ApplyProfileFormValues,
): Promise<ActionResult<ApplyProfile>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = saveApplyProfileSchema.safeParse(input);

    if (!parsed.success) {
      throw AppError.validation(
        parsed.error.issues[0]?.message ?? "Invalid profile.",
      );
    }

    return saveApplyProfileForUser(user.id, parsed.data);
  }, "saveApplyProfileAction");
}
