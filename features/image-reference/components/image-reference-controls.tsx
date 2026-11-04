"use client";

import { memo, useMemo } from "react";
import { ImageReferenceRefineEditor } from "@/features/image-reference/components/image-reference-refine-editor";
import { ImageReferenceSetupEditor } from "@/features/image-reference/components/image-reference-setup-editor";
import { IMAGE_REFERENCE_SETUP_HELPER } from "@/features/image-reference/constants";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { StudioEditor } from "@/features/studio-shell/components/studio-editor";
import { useImageReferenceStudioGenerate } from "@/hooks/image-reference-generations/use-image-reference-studio-generate";

export const ImageReferenceControls = memo(function ImageReferenceControls() {
  const editorPanel = useImageReferenceStore((state) => state.editorPanel);
  const setEditorPanel = useImageReferenceStore(
    (state) => state.setEditorPanel,
  );
  const {
    canStart,
    hasGeneratedResult,
    isGenerating,
    startGeneration,
  } = useImageReferenceStudioGenerate();
  const helperText = canStart
    ? hasGeneratedResult
      ? "Ready to regenerate"
      : "Ready to generate"
    : hasGeneratedResult
      ? "Ready to regenerate"
      : IMAGE_REFERENCE_SETUP_HELPER;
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
