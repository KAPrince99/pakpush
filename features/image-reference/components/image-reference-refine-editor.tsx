"use client";

import { memo } from "react";
import { StudioRefineEditor } from "@/features/studio-shell/components/studio-refine-editor";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";

export const ImageReferenceRefineEditor = memo(
  function ImageReferenceRefineEditor({
    isGenerating,
  }: {
    isGenerating: boolean;
  }) {
    const changePrompt = useImageReferenceStore((state) => state.changePrompt);
    const setChangePrompt = useImageReferenceStore(
      (state) => state.setChangePrompt,
    );

    return (
      <StudioRefineEditor
        id="image-reference-change-prompt"
        value={changePrompt}
        disabled={isGenerating}
        placeholder="e.g. warmer light, use the back of the top…"
        hint="Scene stays locked unless you ask otherwise."
        onChange={setChangePrompt}
      />
    );
  },
);
