"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { resetStudioOnboardingInputSchema } from "@/schemas/studio/studio-onboarding.schema";
import { resetStudioOnboardingForUser } from "@/services/studio-onboarding";
import { syncCurrentUser } from "@/services/users/user.service";
import type { StudioOnboardingState } from "@/types/studio-onboarding";

export async function resetStudioOnboardingAction(input: {
  studioKey: StudioOnboardingState["studioKey"];
}): Promise<ActionResult<StudioOnboardingState>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = resetStudioOnboardingInputSchema.parse(input);
    return resetStudioOnboardingForUser(user.id, parsed);
  }, "resetStudioOnboardingAction");
}
