import "server-only";

import {
  DUMMY_FLAT_LAY_GENERATION_DELAY_MS,
  DUMMY_FLAT_LAY_GENERATION_OUTPUT_URL,
} from "@/features/flat-lay/constants";
import {
  markFlatLayGenerationCompleted,
  markFlatLayGenerationFailed,
  markFlatLayGenerationGenerating,
  markFlatLayGenerationSaving,
} from "@/services/flat-lay-generations/flat-lay-generation.service";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function processDummyFlatLayGeneration(
  generationId: string,
): Promise<FlatLayGeneration> {
  try {
    await markFlatLayGenerationGenerating(generationId);
    await wait(DUMMY_FLAT_LAY_GENERATION_DELAY_MS);
    await markFlatLayGenerationSaving(generationId);
    await wait(DUMMY_FLAT_LAY_GENERATION_DELAY_MS / 2);

    return markFlatLayGenerationCompleted(
      generationId,
      DUMMY_FLAT_LAY_GENERATION_OUTPUT_URL,
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Dummy generation failed unexpectedly.";

    return markFlatLayGenerationFailed(generationId, message, "provider");
  }
}
