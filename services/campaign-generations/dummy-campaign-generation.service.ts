import "server-only";

import {
  DUMMY_CAMPAIGN_GENERATION_DELAY_MS,
  DUMMY_CAMPAIGN_GENERATION_OUTPUT_URL,
} from "@/features/campaign/constants";
import {
  markCampaignGenerationCompleted,
  markCampaignGenerationFailed,
  markCampaignGenerationProcessing,
} from "@/services/campaign-generations/campaign-generation.service";
import type { CampaignGeneration } from "@/types/campaign-generation";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function processDummyCampaignGeneration(
  generationId: string,
): Promise<CampaignGeneration> {
  try {
    await markCampaignGenerationProcessing(generationId);
    await wait(DUMMY_CAMPAIGN_GENERATION_DELAY_MS);

    return markCampaignGenerationCompleted(
      generationId,
      DUMMY_CAMPAIGN_GENERATION_OUTPUT_URL,
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Dummy generation failed unexpectedly.";

    return markCampaignGenerationFailed(generationId, message);
  }
}
