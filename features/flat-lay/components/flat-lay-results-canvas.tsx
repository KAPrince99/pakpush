"use client";

import { memo } from "react";
import { Button } from "@/components/ui/button";
import { FlatLayDetectionBanner } from "@/features/flat-lay/components/flat-lay-detection-banner";
import { FLAT_LAY_EMPTY_RESULT_LABEL } from "@/features/flat-lay/constants";
import { StudioImage } from "@/features/studio-shell/components/studio-image";
import { StudioPartialResultBanner } from "@/features/studio-shell/components/studio-partial-result-banner";
import { StudioResultCanvas } from "@/features/studio-shell/components/studio-result-canvas";
import { useFlatLayStudioGenerate } from "@/hooks/flat-lay-generations/use-flat-lay-studio-generate";

export const FlatLayResultsCanvas = memo(function FlatLayResultsCanvas() {
  const {
    resultUrl,
    resultUrls,
    generationError,
    isGenerating,
    progressMessage,
    retryActiveGeneration,
    status,
  } = useFlatLayStudioGenerate();

  if (status === "failed" && resultUrls.length === 0) {
    return (
      <div className="relative flex h-full w-full items-center justify-center bg-background px-6 text-center">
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
      <FlatLayDetectionBanner />
      <StudioResultCanvas
        className="bg-background"
        outputUrl={resultUrl}
        outputAlt="Generated product photo"
        isGenerating={isGenerating}
        progressMessage={progressMessage}
        emptyLabel={FLAT_LAY_EMPTY_RESULT_LABEL}
        media={
          resultUrl ? (
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <div className="relative aspect-[4/5] h-full max-h-full w-auto max-w-full overflow-hidden">
                <StudioImage
                  src={resultUrl}
                  alt="Generated product photo"
                  className="object-contain"
                />
              </div>
            </div>
          ) : undefined
        }
      />
      {generationError && resultUrls.length > 0 && !isGenerating ? (
        <StudioPartialResultBanner
          message={generationError}
          onRetry={retryActiveGeneration}
        />
      ) : null}
    </div>
  );
});
