"use server";

import { getCampaignGenerationById } from "@/services/campaign-generations";
import { syncCurrentUser } from "@/services/users/user.service";
import { campaignGenerationIdSchema } from "@/schemas/campaign/campaign-generation.schema";
import type { CampaignGeneration } from "@/types/campaign-generation";

export async function getCampaignGenerationQuery(
  generationId: string,
): Promise<CampaignGeneration | null> {
  const user = await syncCurrentUser();
  const parsedId = campaignGenerationIdSchema.parse(generationId);

  return getCampaignGenerationById(parsedId, user.id);
}
