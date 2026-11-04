import "server-only";

import {
  DUMMY_IMAGE_REFERENCE_GENERATION_DELAY_MS,
  DUMMY_IMAGE_REFERENCE_GENERATION_OUTPUT_URL,
} from "@/features/image-reference/constants";
import { logServerError } from "@/lib/errors";
import {
  markImageReferenceGenerationCompleted,
  markImageReferenceGenerationFailed,
  markImageReferenceGenerationGenerating,
  markImageReferenceGenerationSaving,
} from "@/services/image-reference-generations/image-reference-generation-write.service";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function processDummyImageReferenceGeneration(
  generationId: string,
): Promise<ImageReferenceGeneration> {
  try {
    await markImageReferenceGenerationGenerating(generationId);
    await wait(DUMMY_IMAGE_REFERENCE_GENERATION_DELAY_MS);
    await markImageReferenceGenerationSaving(generationId);
    await wait(DUMMY_IMAGE_REFERENCE_GENERATION_DELAY_MS / 2);

    return markImageReferenceGenerationCompleted(
      generationId,
      DUMMY_IMAGE_REFERENCE_GENERATION_OUTPUT_URL,
    );
  } catch (error) {
    logServerError(error, "dummyImageReferenceGenerationService.process");
    const message =
      error instanceof Error
        ? error.message
        : "Dummy generation failed unexpectedly.";

    return markImageReferenceGenerationFailed(generationId, message, "provider");
  }
}
