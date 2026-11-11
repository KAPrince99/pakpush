"use server";

import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import type { UsagePeriod } from "@/features/usage/constants";
import type { UsageSummary } from "@/features/usage/types";
import { getUsageSummaryForUser } from "@/services/usage";
import { syncCurrentUser } from "@/services/users/user.service";

export async function getUsageSummaryAction(
  period: UsagePeriod,
): Promise<ActionResult<UsageSummary>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const resolved: UsagePeriod = period === "month" ? "month" : "week";
    return getUsageSummaryForUser(user.id, resolved);
  }, "getUsageSummaryAction");
}
