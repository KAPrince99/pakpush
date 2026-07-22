"use server";

import { runAction } from "@/lib/actions/run-action";
import { campaignGenerationIdSchema } from "@/schemas/campaign/campaign-generation.schema";
import { deleteCampaignGeneration } from "@/services/campaign-generations";
import { syncCurrentUser } from "@/services/users/user.service";
import type { ActionResult } from "@/lib/actions/result";

export async function deleteCampaignGenerationAction(
  generationId: string,
): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await syncCurrentUser();
    const parsedId = campaignGenerationIdSchema.parse(generationId);
    await deleteCampaignGeneration(user.id, parsedId);
    return { id: parsedId };
  }, "deleteCampaignGenerationAction");
}
