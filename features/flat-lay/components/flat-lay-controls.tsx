"use client";

import { memo, useMemo } from "react";
import { FlatLayRefineEditor } from "@/features/flat-lay/components/flat-lay-refine-editor";
import { FlatLaySetupEditor } from "@/features/flat-lay/components/flat-lay-setup-editor";
import { FLAT_LAY_SETUP_HELPER } from "@/features/flat-lay/constants";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import { useFlatLayStudioGenerate } from "@/hooks/flat-lay-generations/use-flat-lay-studio-generate";
import { StudioEditor } from "@/features/studio-shell/components/studio-editor";

export const FlatLayControls = memo(function FlatLayControls() {
  const editorPanel = useFlatLayStore((state) => state.editorPanel);
  const setEditorPanel = useFlatLayStore((state) => state.setEditorPanel);
  const hasGeneratedResult = useFlatLayStore(
    (state) => state.hasGeneratedResult,
  );
  const { canStart, isGenerating, startGeneration } = useFlatLayStudioGenerate();
  const helperText = canStart
    ? hasGeneratedResult
      ? "Ready to regenerate"
      : "Ready to generate"
    : hasGeneratedResult
      ? "Ready to regenerate"
      : FLAT_LAY_SETUP_HELPER;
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
      helperText={helperText}
      onGenerate={startGeneration}
      settings={settings}
      refine={refine}
    />
  );
});
