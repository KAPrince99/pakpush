import "server-only";

import {
  DUMMY_OUTFIT_GENERATION_DELAY_MS,
  DUMMY_OUTFIT_GENERATION_OUTPUT_URL,
} from "@/features/outfit-reference/constants";
import {
  markOutfitGenerationCompleted,
  markOutfitGenerationFailed,
  markOutfitGenerationGenerating,
  markOutfitGenerationSaving,
} from "@/services/outfit-generations/outfit-generation.service";
import type { OutfitGeneration } from "@/types/outfit-generation";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function processDummyOutfitGeneration(
  generationId: string,
): Promise<OutfitGeneration> {
  try {
    await markOutfitGenerationGenerating(generationId);
    await wait(DUMMY_OUTFIT_GENERATION_DELAY_MS);
    await markOutfitGenerationSaving(generationId);
    await wait(DUMMY_OUTFIT_GENERATION_DELAY_MS / 2);

    return markOutfitGenerationCompleted(
      generationId,
      DUMMY_OUTFIT_GENERATION_OUTPUT_URL,
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Dummy generation failed unexpectedly.";

    return markOutfitGenerationFailed(generationId, message, "provider");
  }
}
