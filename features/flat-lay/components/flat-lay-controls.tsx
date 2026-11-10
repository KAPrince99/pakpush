"use client";

import { memo, useMemo } from "react";
import { FlatLayRefineEditor } from "@/features/flat-lay/components/flat-lay-refine-editor";
import { FlatLaySetupEditor } from "@/features/flat-lay/components/flat-lay-setup-editor";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import { useFlatLayStudioGenerate } from "@/hooks/flat-lay-generations/use-flat-lay-studio-generate";
import { StudioEditor } from "@/features/studio-shell/components/studio-editor";

export const FlatLayControls = memo(function FlatLayControls() {
  const editorPanel = useFlatLayStore((state) => state.editorPanel);
  const setEditorPanel = useFlatLayStore((state) => state.setEditorPanel);
  const { canStart, hasGeneratedResult, isGenerating, startGeneration } =
    useFlatLayStudioGenerate();
  const settings = useMemo(() => <FlatLaySetupEditor />, []);
  const refine = useMemo(
    () => <FlatLayRefineEditor isGenerating={isGenerating} />,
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
      generateButtonId="flat-lay-editor-generate"
    />
  );
});
