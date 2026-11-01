"use client";

import { memo } from "react";
import { Button } from "@/components/ui/button";
import { ON_MODEL_EMPTY_RESULT_LABEL } from "@/features/on-model/constants";
import { useOnModelStudioGenerate } from "@/hooks/on-model-generations/use-on-model-studio-generate";
import {
  selectResultUrl,
  useOnModelStore,
} from "@/features/on-model/store/on-model-store";
import { StudioResultCanvas } from "@/features/studio-shell/components/studio-result-canvas";

export const OnModelResultsCanvas = memo(function OnModelResultsCanvas() {
  const resultUrl = useOnModelStore(selectResultUrl);
  const resultView = useOnModelStore((state) => state.resultView);
  const generationStatus = useOnModelStore((state) => state.generationStatus);
  const generationError = useOnModelStore((state) => state.generationError);
  const { isGenerating, progressMessage, retryActiveGeneration } =
    useOnModelStudioGenerate();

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
      outputAlt={
        resultView === "back"
          ? "Generated on-model photo from behind"
          : "Generated on-model photo"
      }
      isGenerating={isGenerating}
      progressMessage={progressMessage}
      emptyLabel={ON_MODEL_EMPTY_RESULT_LABEL}
    />
  );
});
