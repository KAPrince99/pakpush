"use client";

import { memo, useCallback, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { StudioGenerateButton } from "@/features/studio-shell/components/studio-generate-button";
import {
  STUDIO_BACK_TO_RESULT_LABEL,
  STUDIO_EDIT_SETTINGS_LABEL,
  STUDIO_LOCKED_CONTROL_CLASS,
  type StudioEditorPanel,
} from "@/features/studio-shell/constants";
import { useUsageSummary } from "@/hooks/usage/use-usage-summary";
import { cn } from "@/lib/utils";

type StudioEditorProps = {
  panel: StudioEditorPanel;
  onPanelChange: (panel: StudioEditorPanel) => void;
  isGenerating: boolean;
  hasGeneratedResult: boolean;
  canStart: boolean;
  helperText: string;
  /** Estimated credits for the current selection (Free plan). Hidden on Pro. */
  creditCost?: number | null;
  onGenerate: () => void;
  settings: ReactNode;
  refine: ReactNode;
  generateButtonId?: string;
};

export const StudioEditor = memo(function StudioEditor({
  panel,
  onPanelChange,
  isGenerating,
  hasGeneratedResult,
  canStart,
  helperText,
  creditCost = null,
  onGenerate,
  settings,
  refine,
  generateButtonId,
}: StudioEditorProps) {
  const usageQuery = useUsageSummary("month");
  const isPro = usageQuery.data?.plan === "pro";
  const showResultEditor = panel === "result" && hasGeneratedResult;
  const idleLabel = hasGeneratedResult ? "Regenerate" : "Generate";
  const showCreditCost =
    !isGenerating &&
    !isPro &&
    typeof creditCost === "number" &&
    creditCost > 0;
  const togglePanel = useCallback(() => {
    onPanelChange(panel === "result" ? "settings" : "result");
  }, [onPanelChange, panel]);

  return (
    <>
      <div
        inert={isGenerating}
        className={cn(
          "flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5",
          isGenerating && "pointer-events-none",
        )}
      >
        <h2 className="text-lg font-semibold text-foreground">Editor</h2>
        {hasGeneratedResult ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isGenerating}
            className={isGenerating ? STUDIO_LOCKED_CONTROL_CLASS : undefined}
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
        inert={isGenerating}
        data-studio-editor-scroll
        className={cn(
          "min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-y-contain p-4 sm:p-5",
          isGenerating && "pointer-events-none",
        )}
      >
        {showResultEditor ? refine : settings}
      </div>
      <div className="flex w-full shrink-0 items-center justify-end gap-3 border-t border-border p-4 sm:p-5">
        {isGenerating || !helperText ? null : (
          <p className="mr-auto min-w-0 flex-1 text-xs text-muted">{helperText}</p>
        )}
        <div className="flex shrink-0 items-center gap-3">
          {showCreditCost ? (
            <p
              className="text-sm tabular-nums text-muted"
              aria-label={`${creditCost} credit${creditCost === 1 ? "" : "s"} for this generation`}
            >
              {creditCost} Credit{creditCost === 1 ? "" : "s"}
            </p>
          ) : null}
          <StudioGenerateButton
            id={generateButtonId}
            canStart={canStart}
            isGenerating={isGenerating}
            isRegenerate={hasGeneratedResult}
            label={idleLabel}
            onClick={onGenerate}
          />
        </div>
      </div>
    </>
  );
});
