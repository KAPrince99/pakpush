import { vi } from "vitest";
import {
  selectCanGenerate,
  useImageReferenceStore,
} from "@/features/image-reference/store/image-reference-store";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";

export const startGeneration = vi.fn();
export const retryActiveGeneration = vi.fn();

let activeGeneration: ImageReferenceGeneration | null = null;

export function setMockActiveGeneration(
  generation: ImageReferenceGeneration | null,
) {
  activeGeneration = generation;
}

export function getMockActiveGeneration() {
  return activeGeneration;
}

export function useMockImageReferenceStudioGenerate() {
  const current = getMockActiveGeneration();
  const canGenerate = useImageReferenceStore(selectCanGenerate);
  const isGenerating =
    current?.status === "pending" || current?.status === "processing";
  const failedUpload = current?.error_code === "upload";
  const canRetryFailedJob =
    current?.status === "failed" &&
    !isGenerating &&
    (failedUpload ? canGenerate : true);
  const canStart = isGenerating
    ? false
    : current?.status === "failed"
      ? canRetryFailedJob
      : canGenerate;

  return {
    activeGeneration: current,
    activeGenerationId: current?.id ?? null,
    canStart,
    error: null,
    isGenerating,
    isStarting: false,
    retryActiveGeneration,
    startGeneration,
  };
}
