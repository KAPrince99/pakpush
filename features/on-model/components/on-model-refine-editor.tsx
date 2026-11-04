"use client";

import { memo } from "react";
import { StudioRefineEditor } from "@/features/studio-shell/components/studio-refine-editor";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";

export const OnModelRefineEditor = memo(function OnModelRefineEditor({
  isGenerating,
}: {
  isGenerating: boolean;
}) {
  const changePrompt = useOnModelStore((state) => state.changePrompt);
  const setChangePrompt = useOnModelStore((state) => state.setChangePrompt);

  return (
    <StudioRefineEditor
      id="on-model-change-prompt"
      value={changePrompt}
      disabled={isGenerating}
      placeholder="e.g. warmer light, a closer crop…"
      onChange={setChangePrompt}
    />
  );
});
