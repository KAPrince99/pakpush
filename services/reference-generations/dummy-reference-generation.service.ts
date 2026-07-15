import "server-only";

import {
  DUMMY_REFERENCE_GENERATION_DELAY_MS,
  DUMMY_REFERENCE_GENERATION_OUTPUT_URL,
} from "@/features/reference/constants";
import {
  markReferenceGenerationCompleted,
  markReferenceGenerationFailed,
  markReferenceGenerationProcessing,
} from "@/services/reference-generations/reference-generation.service";
import type { ReferenceGeneration } from "@/types/reference-generation";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function processDummyReferenceGeneration(
  generationId: string,
): Promise<ReferenceGeneration> {
  try {
    await markReferenceGenerationProcessing(generationId);
    await wait(DUMMY_REFERENCE_GENERATION_DELAY_MS);

    return markReferenceGenerationCompleted(
      generationId,
      DUMMY_REFERENCE_GENERATION_OUTPUT_URL,
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Dummy generation failed unexpectedly.";

    return markReferenceGenerationFailed(generationId, message);
  }
}
