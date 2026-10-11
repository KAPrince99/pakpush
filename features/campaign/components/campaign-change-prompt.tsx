"use client";

import { useCampaignStudioGenerate } from "@/hooks/campaign-generations/use-campaign-studio-generate";
import { CAMPAIGN_USER_PROMPT_MAX_LENGTH } from "@/schemas/campaign/campaign-generation.schema";
import { useCampaignStore } from "@/features/campaign/store/campaign-store";
import { cn } from "@/lib/utils";

type CampaignChangePromptProps = {
  className?: string;
  mode?: "generate" | "regenerate";
};

export function CampaignChangePrompt({
  className,
  mode = "generate",
}: CampaignChangePromptProps) {
  const changePrompt = useCampaignStore((state) => state.changePrompt);
  const setChangePrompt = useCampaignStore((state) => state.setChangePrompt);
  const { isGenerating } = useCampaignStudioGenerate();

  return (
    <div className={cn("space-y-2", className)}>
      <label
        htmlFor="campaign-change-prompt"
        className="block text-sm font-medium text-foreground"
      >
        {mode === "regenerate" ? "What should change?" : "Direction (optional)"}
      </label>
      <textarea
        id="campaign-change-prompt"
        rows={3}
        maxLength={CAMPAIGN_USER_PROMPT_MAX_LENGTH}
        disabled={isGenerating}
        value={changePrompt}
        onChange={(event) => setChangePrompt(event.target.value)}
        placeholder={
          mode === "regenerate"
            ? "e.g. warmer light, tighter crop, stronger surface reflection…"
            : "Optional notes for this take…"
        }
        className="w-full resize-y rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent disabled:opacity-60"
      />
      <p className="text-xs text-muted">
        {changePrompt.length}/{CAMPAIGN_USER_PROMPT_MAX_LENGTH}
        {mode === "regenerate"
          ? " · Campaign pose and product identity stay locked unless you ask otherwise."
          : null}
      </p>
    </div>
  );
}
