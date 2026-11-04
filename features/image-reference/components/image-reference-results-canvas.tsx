"use client";

import { memo } from "react";
import { Button } from "@/components/ui/button";
import { IMAGE_REFERENCE_EMPTY_RESULT_LABEL } from "@/features/image-reference/constants";
import { StudioResultCanvas } from "@/features/studio-shell/components/studio-result-canvas";
import { useImageReferenceStudioGenerate } from "@/hooks/image-reference-generations/use-image-reference-studio-generate";

export const ImageReferenceResultsCanvas = memo(
  function ImageReferenceResultsCanvas() {
    const {
      resultUrl,
      generationError,
      isGenerating,
      progressMessage,
      retryActiveGeneration,
      status,
    } = useImageReferenceStudioGenerate();

    if (status === "failed" && !resultUrl) {
      return (
        <div className="flex h-full w-full items-center justify-center px-6 text-center">
          <div className="flex flex-col items-center gap-4">
            <p className="text-base font-medium text-foreground">
              {generationError}
            </p>
            <Button type="button" onClick={retryActiveGeneration}>
              Try again
            </Button>
          </div>
        </div>
      );
    }

    return (
      <StudioResultCanvas
        outputUrl={resultUrl}
        outputAlt="Generated image reference"
        isGenerating={isGenerating}
        progressMessage={progressMessage}
        emptyLabel={IMAGE_REFERENCE_EMPTY_RESULT_LABEL}
      />
    );
  },
);
