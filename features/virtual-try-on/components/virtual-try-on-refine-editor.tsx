"use client";

import { memo } from "react";
import { StudioRefineEditor } from "@/features/studio-shell/components/studio-refine-editor";
import { useVirtualTryOnStore } from "@/features/virtual-try-on/store/virtual-try-on-store";

export const VirtualTryOnRefineEditor = memo(function VirtualTryOnRefineEditor({
  isGenerating,
}: {
  isGenerating: boolean;
}) {
  const changePrompt = useVirtualTryOnStore((state) => state.changePrompt);
  const setChangePrompt = useVirtualTryOnStore(
    (state) => state.setChangePrompt,
  );

  return (
    <StudioRefineEditor
      id="virtual-try-on-change-prompt"
      value={changePrompt}
      disabled={isGenerating}
      onChange={setChangePrompt}
    />
  );
});
