"use client";

import { memo, useEffect, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { StudioModelPanel } from "@/features/studio-shell/components/studio-model-panel";
import type { Model } from "@/features/models/types";

export const StudioModelSheet = memo(function StudioModelSheet({
  open,
  title = "Choose model",
  models,
  selectedModelId,
  hasUpload,
  uploadZone,
  onSelect,
  onClose,
}: {
  open: boolean;
  title?: string;
  models: readonly Model[];
  selectedModelId: string | null;
  hasUpload: boolean;
  uploadZone: ReactNode;
  onSelect: (modelId: string) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  if (!open) {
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
        aria-labelledby="studio-model-sheet-title"
        className="flex max-h-[85vh] w-full max-w-lg flex-col border border-border bg-background shadow-lg"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="shrink-0 border-b border-border px-5 py-4 sm:px-6">
          <h2
            id="studio-model-sheet-title"
            className="text-base font-medium text-foreground"
          >
            {title}
          </h2>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          <StudioModelPanel
            models={models}
            selectedModelId={selectedModelId}
            hasUpload={hasUpload}
            onSelect={onSelect}
            uploadZone={uploadZone}
          />
        </div>
        <div className="shrink-0 flex justify-end border-t border-border px-5 py-3 sm:px-6">
          <Button type="button" variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
});
