"use client";

import { Button } from "@/components/ui/button";
import { ImageReferenceGarmentSlot } from "@/features/image-reference/components/image-reference-garment-slot";
import { ImageReferenceModelPanel } from "@/features/image-reference/components/image-reference-model-panel";
import { getImageReferenceProgressMessage } from "@/features/image-reference/constants";
import {
  selectCanGenerate,
  useImageReferenceStore,
} from "@/features/image-reference/store/image-reference-store";
import { useImageReferenceStudioGenerate } from "@/hooks/image-reference-generations/use-image-reference-studio-generate";

export function ImageReferenceControls() {
  const canGenerate = useImageReferenceStore(selectCanGenerate);
  const {
    activeGeneration,
    canStart,
    error,
    isGenerating,
    retryActiveGeneration,
    startGeneration,
  } = useImageReferenceStudioGenerate();

  const helperText = activeGeneration
    ? getImageReferenceProgressMessage(activeGeneration.status, activeGeneration.stage)
    : isGenerating
      ? getImageReferenceProgressMessage("pending", "preparing")
      : canGenerate
        ? "Ready to generate"
        : "Add a photo and confirm a top or bottom.";

  return (
    <>
      <div className="shrink-0 border-b border-border px-4 py-4 sm:px-5">
        <h2 className="text-lg font-semibold text-foreground">Editor</h2>
      </div>
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-y-contain p-4 sm:p-5">
        <ImageReferenceModelPanel />
        <div className="space-y-3">
          <div>
            <p className="text-sm font-medium text-foreground">Garments</p>
            <p className="mt-1 text-xs text-muted">
              Add a front for a top, a bottom, or both. Back views are optional.
              A front does not count until you confirm it.
            </p>
          </div>
          <ImageReferenceGarmentSlot kind="top" />
          <ImageReferenceGarmentSlot kind="bottom" />
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border p-4 sm:p-5">
        <p className="min-w-0 text-xs text-muted">{helperText}</p>
        <Button
          type="button"
          className="min-w-40 shrink-0 bg-link text-white hover:bg-link-hover hover:opacity-100"
          disabled={!canStart}
          onClick={
            activeGeneration?.status === "failed"
              ? retryActiveGeneration
              : startGeneration
          }
        >
          Generate
        </Button>
      </div>
      {error ? (
        <p className="px-4 pb-4 text-xs text-red-600 sm:px-5 dark:text-red-400">
          {error.message}
        </p>
      ) : null}
    </>
  );
}
