"use client";

import { memo } from "react";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import { StudioBackgroundSheet } from "@/features/studio-shell/components/studio-background-sheet";
import { useFlatLayStudioGenerate } from "@/hooks/flat-lay-generations/use-flat-lay-studio-generate";

export const FlatLayBackgroundSheet = memo(function FlatLayBackgroundSheet() {
  const open = useFlatLayStore((state) => state.backgroundSheetOpen);
  const backgroundPreset = useFlatLayStore((state) => state.backgroundPreset);
  const setBackgroundPreset = useFlatLayStore(
    (state) => state.setBackgroundPreset,
  );
  const closeBackgroundSheet = useFlatLayStore(
    (state) => state.closeBackgroundSheet,
  );
  const { isGenerating } = useFlatLayStudioGenerate();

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
