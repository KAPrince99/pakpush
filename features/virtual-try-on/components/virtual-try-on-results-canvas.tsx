"use client";

import { memo } from "react";
import { Button } from "@/components/ui/button";
import { VIRTUAL_TRY_ON_EMPTY_RESULT_LABEL } from "@/features/virtual-try-on/constants";
import { StudioResultCanvas } from "@/features/studio-shell/components/studio-result-canvas";
import { useVirtualTryOnStudioGenerate } from "@/hooks/virtual-try-on-generations/use-virtual-try-on-studio-generate";

export const VirtualTryOnResultsCanvas = memo(
  function VirtualTryOnResultsCanvas() {
    const {
      resultUrl,
      generationError,
      isGenerating,
      progressMessage,
      retryActiveGeneration,
      status,
    } = useVirtualTryOnStudioGenerate();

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
        outputAlt="Generated virtual try-on"
        isGenerating={isGenerating}
        progressMessage={progressMessage}
        emptyLabel={VIRTUAL_TRY_ON_EMPTY_RESULT_LABEL}
      />
    );
  },
);
