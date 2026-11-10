"use client";

import { memo, useMemo } from "react";
import { OnModelRefineEditor } from "@/features/on-model/components/on-model-refine-editor";
import { OnModelSetupEditor } from "@/features/on-model/components/on-model-setup-editor";
import { useOnModelStudioGenerate } from "@/hooks/on-model-generations/use-on-model-studio-generate";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { StudioEditor } from "@/features/studio-shell/components/studio-editor";

export const OnModelControls = memo(function OnModelControls() {
  const editorPanel = useOnModelStore((state) => state.editorPanel);
  const setEditorPanel = useOnModelStore((state) => state.setEditorPanel);
  const {
    canStart,
    hasGeneratedResult,
    isGenerating,
    startGeneration,
  } = useOnModelStudioGenerate();
  const settings = useMemo(() => <OnModelSetupEditor />, []);
  const refine = useMemo(
    () => <OnModelRefineEditor isGenerating={isGenerating} />,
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
      settings={settings}
      refine={refine}
      generateButtonId="on-model-editor-generate"
    />
  );
});
