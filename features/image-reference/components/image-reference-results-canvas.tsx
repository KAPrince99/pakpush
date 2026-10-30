"use client";

import { memo, useMemo } from "react";
import { ImageReferenceGeneratingWand } from "@/features/image-reference/components/image-reference-generating-wand";
import { ImageReferenceProgressStatus } from "@/features/image-reference/components/image-reference-progress-status";
import { useImageReferenceMockGenerate } from "@/features/image-reference/hooks/use-image-reference-mock-generate";
import { StudioResultCanvas } from "@/features/studio-shell/components/studio-result-canvas";

export const ImageReferenceResultsCanvas = memo(
  function ImageReferenceResultsCanvas() {
    const { isGenerating, outputUrl, progressMessage, status } =
      useImageReferenceMockGenerate();
    const showOutput = status === "completed" && Boolean(outputUrl);
    const progress = useMemo(
      () => (
        <>
          <ImageReferenceGeneratingWand />
          <ImageReferenceProgressStatus message={progressMessage} />
        </>
      ),
      [progressMessage],
    );

    return (
      <StudioResultCanvas
        outputUrl={showOutput ? outputUrl : null}
        outputAlt="Generated image reference"
        isGenerating={isGenerating}
        progress={progress}
      />
    );
  },
);
