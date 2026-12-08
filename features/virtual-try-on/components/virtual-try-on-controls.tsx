"use client";

import { memo, useMemo } from "react";
import { VirtualTryOnRefineEditor } from "@/features/virtual-try-on/components/virtual-try-on-refine-editor";
import { VirtualTryOnSetupEditor } from "@/features/virtual-try-on/components/virtual-try-on-setup-editor";
import { useVirtualTryOnStore } from "@/features/virtual-try-on/store/virtual-try-on-store";
import { estimateVirtualTryOnCredits } from "@/features/usage/credit-costs";
import { StudioEditor } from "@/features/studio-shell/components/studio-editor";
import { useVirtualTryOnStudioGenerate } from "@/hooks/virtual-try-on-generations/use-virtual-try-on-studio-generate";

export const VirtualTryOnControls = memo(function VirtualTryOnControls() {
  const editorPanel = useVirtualTryOnStore((state) => state.editorPanel);
  const setEditorPanel = useVirtualTryOnStore(
    (state) => state.setEditorPanel,
  );
  const { canStart, hasGeneratedResult, isGenerating, startGeneration } =
    useVirtualTryOnStudioGenerate();
  const creditCost = useMemo(() => estimateVirtualTryOnCredits(), []);
  const settings = useMemo(() => <VirtualTryOnSetupEditor />, []);
  const refine = useMemo(
    () => <VirtualTryOnRefineEditor isGenerating={isGenerating} />,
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
      creditCost={creditCost}
      onGenerate={startGeneration}
      generateButtonId="virtual-try-on-editor-generate"
      settings={settings}
      refine={refine}
    />
  );
});
