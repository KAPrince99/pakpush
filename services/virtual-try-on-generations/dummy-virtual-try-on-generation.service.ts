import "server-only";

import {
  DUMMY_VIRTUAL_TRY_ON_GENERATION_DELAY_MS,
  DUMMY_VIRTUAL_TRY_ON_GENERATION_OUTPUT_URL,
} from "@/features/virtual-try-on/constants";
import { logServerError } from "@/lib/errors";
import {
  markVirtualTryOnGenerationCompleted,
  markVirtualTryOnGenerationFailed,
  markVirtualTryOnGenerationGenerating,
  markVirtualTryOnGenerationSaving,
} from "@/services/virtual-try-on-generations/virtual-try-on-generation-write.service";
import type { VirtualTryOnGeneration } from "@/types/virtual-try-on-generation";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function processDummyVirtualTryOnGeneration(
  generationId: string,
): Promise<VirtualTryOnGeneration> {
  try {
    await markVirtualTryOnGenerationGenerating(generationId);
    await wait(DUMMY_VIRTUAL_TRY_ON_GENERATION_DELAY_MS);
    await markVirtualTryOnGenerationSaving(generationId);
    await wait(DUMMY_VIRTUAL_TRY_ON_GENERATION_DELAY_MS / 2);

    return markVirtualTryOnGenerationCompleted(
      generationId,
      DUMMY_VIRTUAL_TRY_ON_GENERATION_OUTPUT_URL,
    );
  } catch (error) {
    logServerError(error, "dummyVirtualTryOnGenerationService.process");
    const message =
      error instanceof Error
        ? error.message
        : "Dummy generation failed unexpectedly.";

    return markVirtualTryOnGenerationFailed(generationId, message, "provider");
  }
}
