"use server";

import { runAction } from "@/lib/actions/run-action";
import { AppError } from "@/lib/errors";
import { applyApplicationIdSchema } from "@/schemas/apply-ai/job.schema";
import { analyzeApplyApplicationForUser } from "@/services/apply-ai";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";
import type { ApplyApplicationWorkspace } from "@/types/apply-ai";

export async function analyzeApplyApplicationAction(
  applicationId: string,
): Promise<ActionResult<ApplyApplicationWorkspace>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = applyApplicationIdSchema.safeParse(applicationId);

    if (!parsed.success) {
      throw AppError.validation("Invalid application.");
    }

    return analyzeApplyApplicationForUser(user.id, parsed.data);
  }, "analyzeApplyApplicationAction");
}
