"use server";

import { runAction } from "@/lib/actions/run-action";
import { AppError } from "@/lib/errors";
import {
  applyResumeFormSchema,
  resumeFromFormValues,
  type ApplyResume,
  type ApplyResumeFormValues,
} from "@/schemas/apply-ai/profile.schema";
import { saveApplyProfileForUser } from "@/services/apply-ai";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";

export async function saveApplyProfileAction(
  input: ApplyResumeFormValues,
): Promise<ActionResult<ApplyResume>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = applyResumeFormSchema.safeParse(input);

    if (!parsed.success) {
      throw AppError.validation(
        parsed.error.issues[0]?.message ?? "Invalid resume details.",
      );
    }

    return saveApplyProfileForUser(user.id, resumeFromFormValues(parsed.data));
  }, "saveApplyProfileAction");
}
