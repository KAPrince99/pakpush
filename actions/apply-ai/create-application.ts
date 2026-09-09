"use server";

import { runAction } from "@/lib/actions/run-action";
import { AppError } from "@/lib/errors";
import {
  createApplyApplicationSchema,
  type CreateApplyApplicationInput,
} from "@/schemas/apply-ai/job.schema";
import { createApplyApplicationForUser } from "@/services/apply-ai";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";
import type { ApplyApplicationWorkspace } from "@/types/apply-ai";

export async function createApplyApplicationAction(
  input: CreateApplyApplicationInput,
): Promise<ActionResult<ApplyApplicationWorkspace>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = createApplyApplicationSchema.safeParse(input);

    if (!parsed.success) {
      throw AppError.validation(
        parsed.error.issues[0]?.message ?? "Invalid job.",
      );
    }

    return createApplyApplicationForUser(user.id, parsed.data);
  }, "createApplyApplicationAction");
}
