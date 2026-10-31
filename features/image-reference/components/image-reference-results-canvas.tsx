"use client";

import { memo } from "react";
import { useImageReferenceMockGenerate } from "@/features/image-reference/hooks/use-image-reference-mock-generate";
import { StudioResultCanvas } from "@/features/studio-shell/components/studio-result-canvas";

export const ImageReferenceResultsCanvas = memo(
  function ImageReferenceResultsCanvas() {
    const { isGenerating, outputUrl, progressMessage, status } =
      useImageReferenceMockGenerate();
    const showOutput = status === "completed" && Boolean(outputUrl);

    return (
      <StudioResultCanvas
        outputUrl={showOutput ? outputUrl : null}
        outputAlt="Generated image reference"
        isGenerating={isGenerating}
        progressMessage={progressMessage}
      />
    );
  },
);
