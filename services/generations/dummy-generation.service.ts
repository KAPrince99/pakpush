import "server-only";

import {
  DUMMY_GENERATION_DELAY_MS,
  DUMMY_GENERATION_OUTPUTS,
} from "@/features/generations/constants";
import {
  markGenerationCompleted,
  markGenerationFailed,
  markGenerationProcessing,
} from "@/services/generations/generation.service";
import type { Generation } from "@/types/generation";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function processDummyGeneration(
  generationId: string,
): Promise<Generation> {
  try {
    await markGenerationProcessing(generationId);
    await wait(DUMMY_GENERATION_DELAY_MS);

    const primaryOutput = DUMMY_GENERATION_OUTPUTS[0];

    if (!primaryOutput) {
      throw new Error("Dummy generation outputs are not configured.");
    }

    return markGenerationCompleted(generationId, primaryOutput.url);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Dummy generation failed unexpectedly.";

    return markGenerationFailed(generationId, message);
  }
}
