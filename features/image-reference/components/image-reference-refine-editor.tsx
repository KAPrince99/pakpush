"use client";

import { memo } from "react";
import { Button } from "@/components/ui/button";
import { StudioRefineEditor } from "@/features/studio-shell/components/studio-refine-editor";
import { STUDIO_LOCKED_CONTROL_CLASS } from "@/features/studio-shell/constants";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { useImageReferenceStudioGenerate } from "@/hooks/image-reference-generations/use-image-reference-studio-generate";
import { useOpenImageReferenceInVirtualTryOn } from "@/hooks/image-reference-generations/use-open-image-reference-in-virtual-try-on";
import { cn } from "@/lib/utils";

export const ImageReferenceRefineEditor = memo(
  function ImageReferenceRefineEditor({
    isGenerating,
  }: {
    isGenerating: boolean;
  }) {
    const changePrompt = useImageReferenceStore((state) => state.changePrompt);
    const setChangePrompt = useImageReferenceStore(
      (state) => state.setChangePrompt,
    );
    const { resultUrl } = useImageReferenceStudioGenerate();
    const { openInVirtualTryOn, isPreparing, error } =
      useOpenImageReferenceInVirtualTryOn();
    const canOpen = Boolean(resultUrl) && !isGenerating && !isPreparing;

    return (
      <div className="space-y-6">
        <StudioRefineEditor
          id="image-reference-change-prompt"
          value={changePrompt}
          disabled={isGenerating}
          onChange={setChangePrompt}
        />

        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground">Next</p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={!canOpen}
            className={cn(
              "w-full sm:w-auto",
              (isGenerating || isPreparing) && STUDIO_LOCKED_CONTROL_CLASS,
            )}
            onClick={() => {
              void openInVirtualTryOn(resultUrl);
            }}
          >
            {isPreparing ? "Opening…" : "Try glasses on"}
          </Button>
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    );
  },
);
