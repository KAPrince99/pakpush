"use client";

import { ImageReferenceGeneratingWand } from "@/features/image-reference/components/image-reference-generating-wand";
import { ImageReferenceProgressStatus } from "@/features/image-reference/components/image-reference-progress-status";
import { useImageReferenceMockGenerate } from "@/features/image-reference/hooks/use-image-reference-mock-generate";

export function ImageReferenceResultsCanvas() {
  const { isGenerating, outputUrl, progressMessage, status } =
    useImageReferenceMockGenerate();
  const showOutput = status === "completed" && outputUrl;

  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col">
      <div className="relative min-h-0 w-full flex-1">
        {showOutput && outputUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={outputUrl}
            alt="Generated image reference"
            className="absolute inset-0 h-full w-full object-contain"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-xl border border-dashed border-border bg-surface px-6 text-center">
            {isGenerating ? (
              <div className="flex flex-col items-center gap-4">
                <ImageReferenceGeneratingWand />
                <ImageReferenceProgressStatus message={progressMessage} />
              </div>
            ) : (
              <div>
                <p className="text-base font-medium text-foreground">
                  No result yet
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
