"use client";

import { memo } from "react";
import { Button } from "@/components/ui/button";
import { ON_MODEL_EMPTY_RESULT_LABEL } from "@/features/on-model/constants";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { StudioPartialResultBanner } from "@/features/studio-shell/components/studio-partial-result-banner";
import { StudioResultCanvas } from "@/features/studio-shell/components/studio-result-canvas";
import { useOnModelStudioGenerate } from "@/hooks/on-model-generations/use-on-model-studio-generate";

export const OnModelResultsCanvas = memo(function OnModelResultsCanvas() {
  const resultView = useOnModelStore((state) => state.resultView);
  const {
    resultUrl,
    generationError,
    isGenerating,
    progressMessage,
    retryActiveGeneration,
    status,
  } = useOnModelStudioGenerate();

  if (status === "failed" && !resultUrl) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-background px-6 text-center">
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
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col bg-background">
      <StudioResultCanvas
        className="bg-background"
        outputUrl={resultUrl}
        outputAlt={
          resultView === "back"
            ? "Generated on-model photo from behind"
            : "Generated on-model photo"
        }
        isGenerating={isGenerating}
        progressMessage={progressMessage}
        emptyLabel={ON_MODEL_EMPTY_RESULT_LABEL}
      />
      {generationError && resultUrl && !isGenerating ? (
        <StudioPartialResultBanner
          message={generationError}
          onRetry={retryActiveGeneration}
        />
      ) : null}
    </div>
  );
});
