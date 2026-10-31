"use client";

import { memo, useMemo } from "react";
import { OnModelSetupEditor } from "@/features/on-model/components/on-model-setup-editor";
import { ON_MODEL_GENERATION_ESTIMATE_MS, ON_MODEL_SETUP_HELPER } from "@/features/on-model/constants";
import { useOnModelStudioGenerate } from "@/hooks/on-model-generations/use-on-model-studio-generate";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { StudioEditor } from "@/features/studio-shell/components/studio-editor";

export const OnModelControls = memo(function OnModelControls() {
  const editorPanel = useOnModelStore((state) => state.editorPanel);
  const setEditorPanel = useOnModelStore((state) => state.setEditorPanel);
  const hasGeneratedResult = useOnModelStore(
    (state) => state.hasGeneratedResult,
  );
  const {
    canStart,
    isGenerating,
    progressMessage,
    startGeneration,
    startedAt,
  } = useOnModelStudioGenerate();
  const helperText = canStart
    ? hasGeneratedResult
      ? "Ready to regenerate"
      : "Ready to generate"
    : hasGeneratedResult
      ? "Ready to regenerate"
      : ON_MODEL_SETUP_HELPER;
  const settings = useMemo(() => <OnModelSetupEditor />, []);
  const refine = useMemo(
    () => (
      <p className="text-sm text-muted">The full-body photo is in the center.</p>
    ),
    [],
  );

  return (
    <StudioEditor
      panel={editorPanel}
      onPanelChange={setEditorPanel}
      isGenerating={isGenerating}
      hasGeneratedResult={hasGeneratedResult}
      canStart={canStart}
      helperText={helperText}
      progressMessage={progressMessage}
      startedAt={startedAt}
      generationDurationMs={ON_MODEL_GENERATION_ESTIMATE_MS}
      onGenerate={startGeneration}
      settings={settings}
      refine={refine}
    />
  );
});
