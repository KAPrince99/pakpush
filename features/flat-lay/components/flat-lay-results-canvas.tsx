"use client";

import { memo } from "react";
import { Button } from "@/components/ui/button";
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
      outputAlt="Generated flat-lay product photo"
      isGenerating={isGenerating}
      progressMessage={progressMessage}
      emptyLabel={FLAT_LAY_EMPTY_RESULT_LABEL}
    />
  );
});
