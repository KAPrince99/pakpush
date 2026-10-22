"use client";

import { Button } from "@/components/ui/button";
import { getOutfitProgressMessage } from "@/features/outfit-reference/constants";
import { useOutfitStudioGenerate } from "@/hooks/outfit-generations/use-outfit-studio-generate";
import { useDownloadImage } from "@/hooks/use-download-image";

function downloadFilename(generationId: string) {
  return `pakstudios-outfit-${generationId.slice(0, 8)}.webp`;
}

export function OutfitResultsCanvas() {
  const {
    activeGeneration,
    canStart,
    isStarting,
    retryActiveGeneration,
  } = useOutfitStudioGenerate();
  const { download, isDownloading, error: downloadError } = useDownloadImage();
  const outputUrl =
    activeGeneration?.status === "completed"
      ? activeGeneration.output_url
      : null;
  const failed = activeGeneration?.status === "failed";
  const title = activeGeneration
    ? getOutfitProgressMessage(activeGeneration.status, activeGeneration.stage)
    : isStarting
      ? getOutfitProgressMessage("pending", "preparing")
      : "No result yet";

  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col">
      <div className="relative min-h-0 w-full flex-1">
        {outputUrl && activeGeneration ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={outputUrl}
              alt="Generated outfit"
              className="absolute inset-0 h-full w-full object-contain"
            />
            <div className="absolute inset-x-0 bottom-4 z-10 flex flex-col items-center gap-3">
              <p className="text-sm font-medium text-foreground">
                {getOutfitProgressMessage(
                  activeGeneration.status,
                  activeGeneration.stage,
                )}
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isDownloading}
                onClick={() =>
                  download(outputUrl, downloadFilename(activeGeneration.id))
                }
              >
                {isDownloading ? "Downloading..." : "Download"}
              </Button>
              {downloadError ? (
                <p className="text-xs text-red-600 dark:text-red-400">
                  {downloadError}
                </p>
              ) : null}
            </div>
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-xl border border-dashed border-border bg-surface px-6 text-center">
            <div>
              <p className="text-base font-medium text-foreground">{title}</p>
              {failed ? (
                <Button
                  type="button"
                  variant="secondary"
                  className="mt-4"
                  disabled={!canStart}
                  onClick={retryActiveGeneration}
                >
                  Try again
                </Button>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
