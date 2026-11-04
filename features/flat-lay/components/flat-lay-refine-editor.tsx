"use client";

import { memo } from "react";
import { StudioRefineEditor } from "@/features/studio-shell/components/studio-refine-editor";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";

export const FlatLayRefineEditor = memo(function FlatLayRefineEditor({
  isGenerating,
}: {
  isGenerating: boolean;
}) {
  const changePrompt = useFlatLayStore((state) => state.changePrompt);
  const setChangePrompt = useFlatLayStore((state) => state.setChangePrompt);

  return (
    <StudioRefineEditor
      id="flat-lay-change-prompt"
      value={changePrompt}
      disabled={isGenerating}
      placeholder="e.g. softer shadows, tighter crop…"
      onChange={setChangePrompt}
    />
  );
});
