"use client";

import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
import { Button } from "@/components/ui/button";
import { CLOTHING_CONFIRM_BEFORE_GENERATE } from "@/features/studio/clothing-guardrails";
import { useStudioGenerate } from "@/hooks/generations/use-studio-generate";
import { useStudioStore } from "@/features/studio/store/studio-store";
import { cn } from "@/lib/utils";

type StudioGenerateButtonProps = {
  className?: string;
  size?: "sm" | "md" | "lg";
  label?: string;
};

export function StudioGenerateButton({
  className,
  size = "md",
  label = "Generate campaign photo",
}: StudioGenerateButtonProps) {
  const { canStart, isGenerating, startGeneration } = useStudioGenerate();
  const uploadedClothing = useStudioStore((state) => state.uploadedClothing);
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
        size={size}
      >
        <span className="inline-flex items-center gap-2">
          {isGenerating ? <PakpushSpinner /> : null}
          {isGenerating ? "Generating..." : label}
        </span>
      </Button>
      {needsTopConfirm ? (
        <p className="text-center text-xs text-red-600 dark:text-red-400">
          {CLOTHING_CONFIRM_BEFORE_GENERATE}
        </p>
      ) : null}
    </div>
  );
}
