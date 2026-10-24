"use client";

import { getImageReferenceProgressMessage } from "@/features/image-reference/constants";
import {
  selectCanGenerate,
  useImageReferenceStore,
} from "@/features/image-reference/store/image-reference-store";

export function useImageReferenceMockGenerate() {
  const canGenerate = useImageReferenceStore(selectCanGenerate);
  const mockGenerationStatus = useImageReferenceStore(
    (state) => state.mockGenerationStatus,
  );
  const mockGenerationStage = useImageReferenceStore(
    (state) => state.mockGenerationStage,
  );
  const mockGenerationStartedAt = useImageReferenceStore(
    (state) => state.mockGenerationStartedAt,
  );
  const outputUrl = useImageReferenceStore((state) => state.outputUrl);
  const hasGeneratedResult = useImageReferenceStore(
    (state) => state.hasGeneratedResult,
  );
  const startMockGeneration = useImageReferenceStore(
    (state) => state.startMockGeneration,
  );

  const isGenerating = mockGenerationStatus === "processing";
  const canStart = canGenerate && !isGenerating;
  const progressStatus =
    mockGenerationStatus === "idle" ? "pending" : mockGenerationStatus;
  const progressMessage = getImageReferenceProgressMessage(
    progressStatus,
    mockGenerationStage,
  );

  function startGeneration() {
    if (!canStart) {
      return;
    }

    startMockGeneration();
  }

  return {
    canGenerate,
    canStart,
    hasGeneratedResult,
    isGenerating,
    outputUrl,
    progressMessage,
    startGeneration,
    status: mockGenerationStatus,
    stage: mockGenerationStage,
    startedAt: mockGenerationStartedAt,
  };
}
