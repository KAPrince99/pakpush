import { vi } from "vitest";
import {
  selectCanGenerate,
  useOutfitReferenceStore,
} from "@/features/outfit-reference/store/outfit-reference-store";
import type { OutfitGeneration } from "@/types/outfit-generation";

export const startGeneration = vi.fn();
export const retryActiveGeneration = vi.fn();

let activeGeneration: OutfitGeneration | null = null;

export function setMockActiveGeneration(
  generation: OutfitGeneration | null,
) {
  activeGeneration = generation;
}

export function getMockActiveGeneration() {
  return activeGeneration;
}

export function useMockOutfitStudioGenerate() {
  const current = getMockActiveGeneration();
  const canGenerate = useOutfitReferenceStore(selectCanGenerate);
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
