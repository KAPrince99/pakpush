"use client";

import { memo } from "react";
import { Button } from "@/components/ui/button";
import { FlatLayDetectionBanner } from "@/features/flat-lay/components/flat-lay-detection-banner";
import { FLAT_LAY_EMPTY_RESULT_LABEL } from "@/features/flat-lay/constants";
import {
  selectResultUrl,
  useFlatLayStore,
} from "@/features/flat-lay/store/flat-lay-store";
import { useFlatLayStudioGenerate } from "@/hooks/flat-lay-generations/use-flat-lay-studio-generate";
import { StudioResultCanvas } from "@/features/studio-shell/components/studio-result-canvas";

export const FlatLayResultsCanvas = memo(function FlatLayResultsCanvas() {
  const resultUrl = useFlatLayStore(selectResultUrl);
  const generationStatus = useFlatLayStore((state) => state.generationStatus);
  const generationError = useFlatLayStore((state) => state.generationError);
  const { isGenerating, progressMessage, retryActiveGeneration } =
    useFlatLayStudioGenerate();

  if (generationStatus === "failed" && !resultUrl) {
    return (
      <div className="relative flex h-full w-full items-center justify-center px-6 text-center">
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
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col">
      <FlatLayDetectionBanner />
      <StudioResultCanvas
        outputUrl={resultUrl}
        outputAlt="Generated product photo"
        isGenerating={isGenerating}
        progressMessage={progressMessage}
        emptyLabel={FLAT_LAY_EMPTY_RESULT_LABEL}
        media={
          resultUrl ? (
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <div className="relative aspect-[4/5] h-full max-h-full w-auto max-w-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resultUrl}
                  alt="Generated product photo"
                  className="h-full w-full object-contain"
                />
              </div>
            </div>
          ) : undefined
        }
      />
    </div>
  );
});
