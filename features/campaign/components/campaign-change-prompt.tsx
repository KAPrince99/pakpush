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
        className="block text-sm font-medium text-zinc-900 dark:text-zinc-100"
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
        className="w-full resize-y rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-400 disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-600"
      />
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        {changePrompt.length}/{CAMPAIGN_USER_PROMPT_MAX_LENGTH}
        {mode === "regenerate"
          ? " · Campaign pose and product identity stay locked unless you ask otherwise."
          : null}
      </p>
    </div>
  );
}
