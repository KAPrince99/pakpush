"use client";

import { memo, useMemo } from "react";
import { ImageReferenceRefineEditor } from "@/features/image-reference/components/image-reference-refine-editor";
import { ImageReferenceSetupEditor } from "@/features/image-reference/components/image-reference-setup-editor";
import { useImageReferenceMockGenerate } from "@/features/image-reference/hooks/use-image-reference-mock-generate";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { StudioEditor } from "@/features/studio-shell/components/studio-editor";

export const ImageReferenceControls = memo(function ImageReferenceControls() {
  const editorPanel = useImageReferenceStore((state) => state.editorPanel);
  const setEditorPanel = useImageReferenceStore(
    (state) => state.setEditorPanel,
  );
  const {
    canGenerate,
    canStart,
    hasGeneratedResult,
    isGenerating,
    startGeneration,
  } = useImageReferenceMockGenerate();
  const helperText = canGenerate
    ? hasGeneratedResult
      ? "Ready to regenerate"
      : "Ready to generate"
    : "Add a photo and a top or bottom.";
  const settings = useMemo(() => <ImageReferenceSetupEditor />, []);
  const refine = useMemo(
    () => <ImageReferenceRefineEditor isGenerating={isGenerating} />,
    [isGenerating],
  );

  return (
    <StudioEditor
      panel={editorPanel}
      onPanelChange={setEditorPanel}
      isGenerating={isGenerating}
      hasGeneratedResult={hasGeneratedResult}
      canStart={canStart}
      helperText={helperText}
      onGenerate={startGeneration}
      settings={settings}
      refine={refine}
    />
  );
});
