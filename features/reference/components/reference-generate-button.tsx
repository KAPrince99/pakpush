"use client";

import { Button } from "@/components/ui/button";
import { CLOTHING_CONFIRM_BEFORE_GENERATE } from "@/features/studio/clothing-guardrails";
import { useReferenceStudioGenerate } from "@/hooks/reference-generations/use-reference-studio-generate";
import { useReferenceStore } from "@/features/reference/store/reference-store";
import { cn } from "@/lib/utils";

type ReferenceGenerateButtonProps = {
  className?: string;
  label?: string;
};

export function ReferenceGenerateButton({
  className,
  label = "Generate campaign photo",
}: ReferenceGenerateButtonProps) {
  const { canStart, isGenerating, startGeneration } =
    useReferenceStudioGenerate();
  const uploadedClothing = useReferenceStore((state) => state.uploadedClothing);
  const needsTopConfirm = Boolean(
    uploadedClothing && !uploadedClothing.confirmedTop,
  );

  return (
    <div className="space-y-2">
      <Button
        type="button"
        className={cn("w-full sm:w-auto", className)}
        disabled={!canStart}
        onClick={startGeneration}
      >
        {isGenerating ? "Generating..." : label}
      </Button>
      {needsTopConfirm ? (
        <p className="text-center text-xs text-red-600 dark:text-red-400">
          {CLOTHING_CONFIRM_BEFORE_GENERATE}
        </p>
      ) : null}
    </div>
  );
}
