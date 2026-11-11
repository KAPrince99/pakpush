"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { upsertStudioOnboardingInputSchema } from "@/schemas/studio/studio-onboarding.schema";
import { upsertStudioOnboardingForUser } from "@/services/studio-onboarding";
import { syncCurrentUser } from "@/services/users/user.service";
import type { StudioOnboardingState } from "@/types/studio-onboarding";

export async function upsertStudioOnboardingAction(input: {
  studioKey: StudioOnboardingState["studioKey"];
  status: "skipped" | "completed";
}): Promise<ActionResult<StudioOnboardingState>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = upsertStudioOnboardingInputSchema.parse(input);
    return upsertStudioOnboardingForUser(user.id, parsed);
  }, "upsertStudioOnboardingAction");
}
