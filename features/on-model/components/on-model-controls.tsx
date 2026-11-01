"use client";

import { memo, useMemo } from "react";
import { OnModelRefineEditor } from "@/features/on-model/components/on-model-refine-editor";
import { OnModelSetupEditor } from "@/features/on-model/components/on-model-setup-editor";
import {
  ON_MODEL_GENERATION_ESTIMATE_MS,
  ON_MODEL_PAIR_GENERATION_ESTIMATE_MS,
  ON_MODEL_SETUP_HELPER,
} from "@/features/on-model/constants";
import { useOnModelStudioGenerate } from "@/hooks/on-model-generations/use-on-model-studio-generate";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { StudioEditor } from "@/features/studio-shell/components/studio-editor";

export const OnModelControls = memo(function OnModelControls() {
  const editorPanel = useOnModelStore((state) => state.editorPanel);
  const outputChoice = useOnModelStore((state) => state.outputChoice);
  const setEditorPanel = useOnModelStore((state) => state.setEditorPanel);
  const hasGeneratedResult = useOnModelStore(
    (state) => state.hasGeneratedResult,
  );
  const {
    canStart,
    isGenerating,
    progressMessage,
    stage,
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
      helperText={helperText}
      progressMessage={progressMessage}
      startedAt={startedAt}
      generationStage={stage}
      generationDurationMs={
        outputChoice === "front_and_back"
          ? ON_MODEL_PAIR_GENERATION_ESTIMATE_MS
          : ON_MODEL_GENERATION_ESTIMATE_MS
      }
      onGenerate={startGeneration}
      settings={settings}
      refine={refine}
    />
  );
});
