"use client";

import { memo } from "react";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { StudioBackgroundSheet } from "@/features/studio-shell/components/studio-background-sheet";
import { useOnModelStudioGenerate } from "@/hooks/on-model-generations/use-on-model-studio-generate";

export const OnModelBackgroundSheet = memo(function OnModelBackgroundSheet() {
  const open = useOnModelStore((state) => state.backgroundSheetOpen);
  const backgroundPreset = useOnModelStore((state) => state.backgroundPreset);
  const setBackgroundPreset = useOnModelStore(
    (state) => state.setBackgroundPreset,
  );
  const closeBackgroundSheet = useOnModelStore(
    (state) => state.closeBackgroundSheet,
  );
  const { isGenerating } = useOnModelStudioGenerate();

  return (
    <StudioBackgroundSheet
      open={open}
      value={backgroundPreset}
      disabled={isGenerating}
      description=""
      onClose={closeBackgroundSheet}
      onSelect={setBackgroundPreset}
    />
  );
});
