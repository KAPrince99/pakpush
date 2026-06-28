"use client";

import { Button } from "@/components/ui/button";
import { useStudioGenerate } from "@/hooks/generations/use-studio-generate";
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

  return (
    <Button
      type="button"
      className={cn("w-full sm:w-auto", className)}
      disabled={!canStart}
      onClick={startGeneration}
      size={size}
    >
      {isGenerating ? "Generating..." : label}
    </Button>
  );
}
