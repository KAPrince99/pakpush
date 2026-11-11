"use client";

import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
import { Button } from "@/components/ui/button";
import { useCampaignStudioGenerate } from "@/hooks/campaign-generations/use-campaign-studio-generate";
import { cn } from "@/lib/utils";

type CampaignGenerateButtonProps = {
  className?: string;
  label?: string;
};

export function CampaignGenerateButton({
  className,
  label = "Generate campaign shot",
}: CampaignGenerateButtonProps) {
  const { canStart, isGenerating, startGeneration } =
    useCampaignStudioGenerate();

  return (
    <Button
      type="button"
      className={cn("w-full sm:w-auto", className)}
      disabled={!canStart}
      onClick={startGeneration}
    >
      <span className="inline-flex items-center gap-2">
        {isGenerating ? <PakpushSpinner /> : null}
        {isGenerating ? "Generating..." : label}
      </span>
    </Button>
  );
}
