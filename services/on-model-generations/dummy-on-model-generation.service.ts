import "server-only";

import {
  DUMMY_ON_MODEL_GENERATION_DELAY_MS,
  DUMMY_ON_MODEL_GENERATION_OUTPUT_URL,
} from "@/features/on-model/constants";
import {
  markOnModelGenerationCompleted,
  markOnModelGenerationFailed,
  markOnModelGenerationGenerating,
  markOnModelGenerationSaving,
} from "@/services/on-model-generations/on-model-generation.service";
import type { OnModelGeneration } from "@/types/on-model-generation";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function processDummyOnModelGeneration(
  generationId: string,
): Promise<OnModelGeneration> {
  try {
    await markOnModelGenerationGenerating(generationId);
    await wait(DUMMY_ON_MODEL_GENERATION_DELAY_MS);
    await markOnModelGenerationSaving(generationId);
    await wait(DUMMY_ON_MODEL_GENERATION_DELAY_MS / 2);

    return markOnModelGenerationCompleted(
      generationId,
      DUMMY_ON_MODEL_GENERATION_OUTPUT_URL,
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Dummy generation failed unexpectedly.";

    return markOnModelGenerationFailed(generationId, message, "provider");
  }
}
