"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { studioOnboardingKeySchema } from "@/schemas/studio/studio-onboarding.schema";
import { getStudioOnboardingForUser } from "@/services/studio-onboarding";
import { syncCurrentUser } from "@/services/users/user.service";
import type {
  StudioOnboardingKey,
  StudioOnboardingState,
} from "@/types/studio-onboarding";

export async function getStudioOnboardingAction(
  studioKey: StudioOnboardingKey,
): Promise<ActionResult<StudioOnboardingState>> {
  return runAction(async () => {
    const parsedKey = studioOnboardingKeySchema.parse(studioKey);
    const user = await syncCurrentUser();
    return getStudioOnboardingForUser(user.id, parsedKey);
  }, "getStudioOnboardingAction");
}
