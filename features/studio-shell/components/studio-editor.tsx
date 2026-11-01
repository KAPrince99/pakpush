"use client";

import { memo, useCallback, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { StudioGenerateButton } from "@/features/studio-shell/components/studio-generate-button";
import type { StudioGenerateStage } from "@/features/studio-shell/generate-fill";
import {
  STUDIO_BACK_TO_RESULT_LABEL,
  STUDIO_EDIT_SETTINGS_LABEL,
  type StudioEditorPanel,
} from "@/features/studio-shell/constants";
import { cn } from "@/lib/utils";

type StudioEditorProps = {
  panel: StudioEditorPanel;
  onPanelChange: (panel: StudioEditorPanel) => void;
  isGenerating: boolean;
  hasGeneratedResult: boolean;
  canStart: boolean;
  helperText: string;
  progressMessage: string;
  startedAt: number | null;
  generationDurationMs: number;
  generationStage: StudioGenerateStage;
  onGenerate: () => void;
  settings: ReactNode;
  refine: ReactNode;
};

export const StudioEditor = memo(function StudioEditor({
  panel,
  onPanelChange,
  isGenerating,
  hasGeneratedResult,
  canStart,
  helperText,
  progressMessage,
  startedAt,
  generationDurationMs,
  generationStage,
  onGenerate,
  settings,
  refine,
}: StudioEditorProps) {
  const showResultEditor =
    panel === "result" && (hasGeneratedResult || isGenerating);
  const idleLabel = hasGeneratedResult ? "Regenerate" : "Generate";
  const togglePanel = useCallback(() => {
    onPanelChange(panel === "result" ? "settings" : "result");
  }, [onPanelChange, panel]);

  return (
    <>
      <div
        className={cn(
          "flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5",
          isGenerating && "pointer-events-none opacity-50",
        )}
      >
        <h2 className="text-lg font-semibold text-foreground">Editor</h2>
        {hasGeneratedResult ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isGenerating}
            onClick={togglePanel}
          >
            {panel === "result"
              ? STUDIO_EDIT_SETTINGS_LABEL
              : STUDIO_BACK_TO_RESULT_LABEL}
          </Button>
        ) : null}
      </div>
      <div
        aria-busy={isGenerating}
        data-studio-editor-scroll
        className={cn(
          "min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-y-contain p-4 sm:p-5",
          isGenerating && "pointer-events-none opacity-50",
        )}
      >
        {showResultEditor ? refine : settings}
      </div>
      <div className="flex w-full shrink-0 items-center gap-3 border-t border-border p-4 sm:p-5">
        {isGenerating ? null : (
          <p className="min-w-0 flex-1 text-xs text-muted">{helperText}</p>
        )}
        <StudioGenerateButton
          canStart={canStart}
          isGenerating={isGenerating}
          isRegenerate={hasGeneratedResult}
          label={isGenerating ? progressMessage : idleLabel}
          startedAt={startedAt}
          durationMs={generationDurationMs}
          stage={generationStage}
          onClick={onGenerate}
        />
      </div>
    </>
  );
});
