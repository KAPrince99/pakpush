"use client";

import { memo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { StudioGarmentAngleBox } from "@/features/studio-shell/components/studio-garment-angle-box";
import type { StudioSamplePhoto } from "@/features/studio-shell/sample-photos";
import type {
  StudioGarmentKind,
  StudioGarmentViews,
} from "@/features/studio-shell/types";
import type { UploadedModel } from "@/features/models/types";

const TITLES: Record<StudioGarmentKind, string> = {
  top: "Top garment",
  bottom: "Bottom garment",
};

export const StudioGarmentSheet = memo(function StudioGarmentSheet({
  kind,
  views,
  frontSamples,
  onFrontFile,
  onBackFile,
  onFrontClear,
  onBackClear,
  onClose,
}: {
  kind: StudioGarmentKind | null;
  views: StudioGarmentViews | null;
  frontSamples?: readonly StudioSamplePhoto[];
  onFrontFile: (file: UploadedModel) => void;
  onBackFile: (file: UploadedModel) => void;
  onFrontClear: () => void;
  onBackClear: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!kind) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [kind, onClose]);

  if (!kind || !views) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="studio-garment-sheet-title"
        className="flex max-h-[85vh] w-full max-w-md flex-col border border-border bg-background shadow-lg"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="shrink-0 border-b border-border px-5 py-4 sm:px-6">
          <h2
            id="studio-garment-sheet-title"
            className="text-base font-medium text-foreground"
          >
            {TITLES[kind]}
          </h2>
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
          <StudioGarmentAngleBox
            label="Front"
            photo={views.front}
            samples={frontSamples}
            onFile={onFrontFile}
            onClear={onFrontClear}
          />
          <StudioGarmentAngleBox
            label="Back"
            optional
            photo={views.back}
            onFile={onBackFile}
            onClear={onBackClear}
          />
        </div>
        <div className="shrink-0 flex justify-end border-t border-border px-5 py-3 sm:px-6">
          <Button type="button" variant="secondary" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
});
