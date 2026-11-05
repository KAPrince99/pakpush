"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { StudioBackgroundPresets } from "@/features/studio-shell/components/studio-background-presets";
import type { StudioBackgroundPreset } from "@/features/studio-shell/generation-options";

export function StudioBackgroundSheet({
  open,
  value,
  disabled = false,
  title = "Select background",
  description = "Choose the studio backdrop for this generate.",
  onClose,
  onSelect,
}: {
  open: boolean;
  value: StudioBackgroundPreset;
  disabled?: boolean;
  title?: string;
  description?: string;
  onClose: () => void;
  onSelect: (preset: StudioBackgroundPreset) => void;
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

  function selectPreset(preset: StudioBackgroundPreset) {
    onSelect(preset);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="studio-background-title"
        className="w-full max-w-md border border-border bg-background p-5 shadow-lg sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="space-y-4">
          <div>
            <h2
              id="studio-background-title"
              className="text-base font-medium text-foreground"
            >
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-xs text-muted">{description}</p>
            ) : null}
          </div>
          <StudioBackgroundPresets
            value={value}
            disabled={disabled}
            onChange={selectPreset}
            showHeader={false}
          />
          <div className="flex justify-end">
            <Button type="button" variant="secondary" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
