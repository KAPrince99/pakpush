import "server-only";

import { after } from "next/server";
import { getGenerationMode } from "@/lib/generations/mode";
import { processDummyImageReferenceGeneration } from "@/services/image-reference-generations/dummy-image-reference-generation.service";
import { processLiveImageReferenceGeneration } from "@/services/image-reference-generations/live-image-reference-generation.service";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";

export function scheduleImageReferenceJob(
  generationId: string,
): Promise<ImageReferenceGeneration> | null {
  if (getGenerationMode() === "dummy") {
    return processDummyImageReferenceGeneration(generationId);
  }

  after(() => processLiveImageReferenceGeneration(generationId));
  return null;
}
