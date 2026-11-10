"use client";

import { memo, useMemo } from "react";
import { ImageReferenceRefineEditor } from "@/features/image-reference/components/image-reference-refine-editor";
import { ImageReferenceSetupEditor } from "@/features/image-reference/components/image-reference-setup-editor";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { StudioEditor } from "@/features/studio-shell/components/studio-editor";
import { useImageReferenceStudioGenerate } from "@/hooks/image-reference-generations/use-image-reference-studio-generate";

export const ImageReferenceControls = memo(function ImageReferenceControls() {
  const editorPanel = useImageReferenceStore((state) => state.editorPanel);
  const setEditorPanel = useImageReferenceStore(
    (state) => state.setEditorPanel,
  );
  const { canStart, hasGeneratedResult, isGenerating, startGeneration } =
    useImageReferenceStudioGenerate();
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
      helperText=""
      onGenerate={startGeneration}
      generateButtonId="image-reference-editor-generate"
      settings={settings}
      refine={refine}
    />
  );
});
