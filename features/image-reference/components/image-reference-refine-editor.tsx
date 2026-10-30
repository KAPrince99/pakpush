"use client";

import { memo } from "react";
import { Button } from "@/components/ui/button";
import { ImageReferenceChangePrompt } from "@/features/image-reference/components/image-reference-change-prompt";
import { IMAGE_REFERENCE_NEXT_ACTIONS } from "@/features/image-reference/constants";

type ImageReferenceRefineEditorProps = {
  isGenerating: boolean;
};

export const ImageReferenceRefineEditor = memo(function ImageReferenceRefineEditor({
  isGenerating,
}: ImageReferenceRefineEditorProps) {
  return (
    <div className="space-y-6">
      <ImageReferenceChangePrompt disabled={isGenerating} />
      <div className="space-y-3">
        <div>
          <p className="text-base font-semibold text-foreground">Next</p>
          <p className="mt-1 text-xs text-muted">Choose a next step.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {IMAGE_REFERENCE_NEXT_ACTIONS.map((label) => (
            <Button
              key={label}
              type="button"
              variant="secondary"
              disabled={isGenerating}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
});
