"use client";

import { Button } from "@/components/ui/button";
import { useReferenceStudioGenerate } from "@/hooks/reference-generations/use-reference-studio-generate";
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

  return (
    <Button
      type="button"
      className={cn("w-full sm:w-auto", className)}
      disabled={!canStart}
      onClick={startGeneration}
    >
      {isGenerating ? "Generating..." : label}
    </Button>
  );
}
