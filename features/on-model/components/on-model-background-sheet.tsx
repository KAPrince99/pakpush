"use client";

import { memo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { OnModelBackgroundScenes } from "@/features/on-model/components/on-model-background-scenes";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { StudioBackgroundPresets } from "@/features/studio-shell/components/studio-background-presets";
import { useOnModelStudioGenerate } from "@/hooks/on-model-generations/use-on-model-studio-generate";

export const OnModelBackgroundSheet = memo(function OnModelBackgroundSheet() {
  const open = useOnModelStore((state) => state.backgroundSheetOpen);
  const backgroundPreset = useOnModelStore((state) => state.backgroundPreset);
  const backgroundSceneId = useOnModelStore((state) => state.backgroundSceneId);
  const setBackgroundPreset = useOnModelStore(
    (state) => state.setBackgroundPreset,
  );
  const setBackgroundSceneId = useOnModelStore(
    (state) => state.setBackgroundSceneId,
  );
  const closeBackgroundSheet = useOnModelStore(
    (state) => state.closeBackgroundSheet,
  );
  const { isGenerating } = useOnModelStudioGenerate();

  useEffect(() => {
    if (!open) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeBackgroundSheet();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeBackgroundSheet, open]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      onClick={closeBackgroundSheet}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="on-model-background-title"
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto border border-border bg-background p-5 shadow-lg sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="space-y-5">
          <div>
            <h2
              id="on-model-background-title"
              className="text-base font-medium text-foreground"
            >
              Select background
            </h2>
            <p className="mt-1 text-xs text-muted">
              Studio colors or a real-life scene for this On-Model generate.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wide text-foreground uppercase">
              Studio
            </p>
            <StudioBackgroundPresets
              value={backgroundSceneId ? null : backgroundPreset}
              disabled={isGenerating}
              onChange={(preset) => {
                setBackgroundPreset(preset);
                closeBackgroundSheet();
              }}
              showHeader={false}
            />
          </div>

          <OnModelBackgroundScenes
            value={backgroundSceneId}
            disabled={isGenerating}
            onChange={(sceneId) => {
              setBackgroundSceneId(sceneId);
              closeBackgroundSheet();
            }}
          />

          <div className="flex justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={closeBackgroundSheet}
            >
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
});
