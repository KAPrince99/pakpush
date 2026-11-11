"use server";

import { runAction } from "@/lib/actions/run-action";
import type { BrandSettings } from "@/features/brand/types";
import { upsertBrandSettingsInputSchema } from "@/schemas/brand/brand-settings.schema";
import { upsertBrandSettingsForUser } from "@/services/brand";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";

export async function upsertBrandSettingsAction(input: {
  backgroundPreset: BrandSettings["backgroundPreset"];
  onModelBackgroundSceneId: BrandSettings["onModelBackgroundSceneId"];
  modelId: BrandSettings["modelId"];
}): Promise<ActionResult<BrandSettings>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsed = upsertBrandSettingsInputSchema.parse(input);
    return upsertBrandSettingsForUser(user.id, parsed);
  }, "upsertBrandSettingsAction");
}
