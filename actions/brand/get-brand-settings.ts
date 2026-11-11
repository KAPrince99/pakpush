"use server";

import { runAction } from "@/lib/actions/run-action";
import type { BrandSettings } from "@/features/brand/types";
import { getBrandSettingsForUser } from "@/services/brand";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";

export async function getBrandSettingsAction(): Promise<
  ActionResult<BrandSettings>
> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    return getBrandSettingsForUser(user.id);
  }, "getBrandSettingsAction");
}
