"use server";

import { applyApplicationIdSchema } from "@/schemas/apply-ai/job.schema";
import { getApplyApplicationForUser } from "@/services/apply-ai";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ApplyApplicationWorkspace } from "@/types/apply-ai";

export async function getApplyApplicationQuery(
  applicationId: string,
): Promise<ApplyApplicationWorkspace | null> {
  const user = await syncCurrentUser();
  const parsed = applyApplicationIdSchema.safeParse(applicationId);

  if (!parsed.success) {
    return null;
  }

  return getApplyApplicationForUser(user.id, parsed.data);
}
