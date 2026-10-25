"use client";

import { Button } from "@/components/ui/button";
import { ImageReferenceGenerateButton } from "@/features/image-reference/components/image-reference-generate-button";
import { ImageReferenceRefineEditor } from "@/features/image-reference/components/image-reference-refine-editor";
import { ImageReferenceSetupEditor } from "@/features/image-reference/components/image-reference-setup-editor";
import {
  IMAGE_REFERENCE_BACK_TO_RESULT_LABEL,
  IMAGE_REFERENCE_EDIT_SETTINGS_LABEL,
} from "@/features/image-reference/constants";
import { useImageReferenceMockGenerate } from "@/features/image-reference/hooks/use-image-reference-mock-generate";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { cn } from "@/lib/utils";

export function ImageReferenceControls() {
  const editorPanel = useImageReferenceStore((state) => state.editorPanel);
  const setEditorPanel = useImageReferenceStore(
    (state) => state.setEditorPanel,
  );
  const {
    canGenerate,
    canStart,
    hasGeneratedResult,
    isGenerating,
    progressMessage,
    startGeneration,
    startedAt,
  } = useImageReferenceMockGenerate();

  const showResultEditor =
    editorPanel === "result" && (hasGeneratedResult || isGenerating);
  const helperText = canGenerate
    ? hasGeneratedResult
      ? "Ready to regenerate"
      : "Ready to generate"
    : "Add a photo and confirm a top or bottom.";
  const idleLabel = hasGeneratedResult ? "Regenerate" : "Generate";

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
            onClick={() =>
              setEditorPanel(editorPanel === "result" ? "settings" : "result")
            }
          >
            {editorPanel === "result"
              ? IMAGE_REFERENCE_EDIT_SETTINGS_LABEL
              : IMAGE_REFERENCE_BACK_TO_RESULT_LABEL}
          </Button>
        ) : null}
      </div>
      <div
        aria-busy={isGenerating}
        className={cn(
          "min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-y-contain p-4 sm:p-5",
          isGenerating && "pointer-events-none opacity-50",
        )}
      >
        {showResultEditor ? (
          <ImageReferenceRefineEditor isGenerating={isGenerating} />
        ) : (
          <ImageReferenceSetupEditor />
        )}
      </div>
      <div className="flex shrink-0 items-center gap-3 border-t border-border p-4 sm:p-5">
        {isGenerating ? null : (
          <p className="min-w-0 flex-1 text-xs text-muted">{helperText}</p>
        )}
        <ImageReferenceGenerateButton
          canStart={canStart}
          isGenerating={isGenerating}
          isRegenerate={hasGeneratedResult}
          label={isGenerating ? progressMessage : idleLabel}
          startedAt={startedAt}
          onClick={startGeneration}
        />
      </div>
    </>
  );
}
