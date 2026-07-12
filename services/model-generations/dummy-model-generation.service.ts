import "server-only";

import {
  DUMMY_MODEL_GENERATION_DELAY_MS,
  DUMMY_MODEL_GENERATION_OUTPUT_URL,
} from "@/features/model-generation/constants";
import {
  markModelGenerationCompleted,
  markModelGenerationFailed,
  markModelGenerationProcessing,
} from "@/services/model-generations/model-generation.service";
import type { ModelGeneration } from "@/types/model-generation";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function processDummyModelGeneration(
  generationId: string,
): Promise<ModelGeneration> {
  try {
    await markModelGenerationProcessing(generationId);
    await wait(DUMMY_MODEL_GENERATION_DELAY_MS);
    return markModelGenerationCompleted(
      generationId,
      DUMMY_MODEL_GENERATION_OUTPUT_URL,
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Dummy model generation failed unexpectedly.";

    return markModelGenerationFailed(generationId, message);
  }
}
