"use client";

import { useCallback, useRef } from "react";
import { getImageReferenceProgressMessage } from "@/features/image-reference/constants";
import {
  selectCanGenerate,
  useImageReferenceStore,
} from "@/features/image-reference/store/image-reference-store";
import { getLatestLibraryImageQuery } from "@/server/queries/library/get-latest-library-image";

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
  const setMockOutputUrl = useImageReferenceStore(
    (state) => state.setMockOutputUrl,
  );
  const startingRef = useRef(false);

  const isGenerating = mockGenerationStatus === "processing";
  const canStart = canGenerate && !isGenerating;
  const progressStatus =
    mockGenerationStatus === "idle" ? "pending" : mockGenerationStatus;
  const progressMessage = getImageReferenceProgressMessage(
    progressStatus,
    mockGenerationStage,
  );

  const startGeneration = useCallback(() => {
    if (!canStart || startingRef.current) {
      return;
    }

    startingRef.current = true;
    void getLatestLibraryImageQuery()
      .then((url) => {
        if (url) {
          setMockOutputUrl(url);
        }
        startMockGeneration();
      })
      .finally(() => {
        startingRef.current = false;
      });
  }, [canStart, setMockOutputUrl, startMockGeneration]);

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
