import "server-only";

import {
  DUMMY_FLAT_LAY_GENERATION_DELAY_MS,
  DUMMY_FLAT_LAY_GENERATION_OUTPUT_URL,
} from "@/features/flat-lay/constants";
import { hasSavedFlatLayDetection } from "@/lib/ai/flat-lay/detection-from-generation";
import { logServerError } from "@/lib/errors";
import type { FlatLayProductDetection } from "@/schemas/flat-lay/product-detection.schema";
import {
  markFlatLayGenerationCompleted,
  markFlatLayGenerationDetecting,
  markFlatLayGenerationFailed,
  markFlatLayGenerationGenerating,
  markFlatLayGenerationSaving,
  saveFlatLayGenerationDetection,
} from "@/services/flat-lay-generations/flat-lay-generation-write.service";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";

const DUMMY_DETECTION: FlatLayProductDetection = {
  category: "clothing",
  clothingSubtype: "tops",
  productType: "sample garment",
  recommendedPresentation: "neatly arranged flat lay",
  confidence: 1,
};

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function processDummyFlatLayGeneration(
  generationId: string,
): Promise<FlatLayGeneration> {
  try {
    let generation = await markFlatLayGenerationDetecting(generationId);
    await wait(DUMMY_FLAT_LAY_GENERATION_DELAY_MS / 2);

    // Combined/separate create may already have saved detection — do not overwrite.
    if (!hasSavedFlatLayDetection(generation)) {
      generation = await saveFlatLayGenerationDetection(
        generationId,
        DUMMY_DETECTION,
      );
    }

    await markFlatLayGenerationGenerating(generationId);
    await wait(DUMMY_FLAT_LAY_GENERATION_DELAY_MS);
    await markFlatLayGenerationSaving(generationId);
    await wait(DUMMY_FLAT_LAY_GENERATION_DELAY_MS / 2);

    return markFlatLayGenerationCompleted(
      generationId,
      DUMMY_FLAT_LAY_GENERATION_OUTPUT_URL,
    );
  } catch (error) {
    logServerError(error, "dummyFlatLayGenerationService.process");
    const message =
      error instanceof Error
        ? error.message
        : "Dummy generation failed unexpectedly.";

    return markFlatLayGenerationFailed(generationId, message, "provider");
  }
}
