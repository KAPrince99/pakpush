import "server-only";

import {
  DUMMY_ON_MODEL_GENERATION_BACK_OUTPUT_URL,
  DUMMY_ON_MODEL_GENERATION_DELAY_MS,
  DUMMY_ON_MODEL_GENERATION_OUTPUT_URL,
} from "@/features/on-model/constants";
import { logServerError } from "@/lib/errors";
import { getOnModelGenerationById } from "@/services/on-model-generations/on-model-generation-read.service";
import {
  markOnModelGenerationCompleted,
  markOnModelGenerationFailed,
  markOnModelGenerationGenerating,
  markOnModelGenerationSaving,
} from "@/services/on-model-generations/on-model-generation-write.service";
import type { OnModelGeneration } from "@/types/on-model-generation";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function processDummyOnModelGeneration(
  generationId: string,
): Promise<OnModelGeneration> {
  try {
    const generation = await getOnModelGenerationById(generationId);
    await markOnModelGenerationGenerating(generationId);
    await wait(DUMMY_ON_MODEL_GENERATION_DELAY_MS);
    await markOnModelGenerationSaving(generationId);
    await wait(DUMMY_ON_MODEL_GENERATION_DELAY_MS / 2);

    return markOnModelGenerationCompleted(
      generationId,
      DUMMY_ON_MODEL_GENERATION_OUTPUT_URL,
      generation?.output_choice === "front_and_back"
        ? DUMMY_ON_MODEL_GENERATION_BACK_OUTPUT_URL
        : undefined,
    );
  } catch (error) {
    logServerError(error, "dummyOnModelGenerationService.process");
    const message =
      error instanceof Error
        ? error.message
        : "Dummy generation failed unexpectedly.";

    return markOnModelGenerationFailed(generationId, message, "provider");
  }
}
