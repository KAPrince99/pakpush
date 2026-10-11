"use client";

import { useReferenceStudioGenerate } from "@/hooks/reference-generations/use-reference-studio-generate";
import { REFERENCE_USER_PROMPT_MAX_LENGTH } from "@/schemas/reference/reference-generation.schema";
import { useReferenceStore } from "@/features/reference/store/reference-store";
import { cn } from "@/lib/utils";

type ReferenceChangePromptProps = {
  className?: string;
  /** Emphasize regenerate copy after a result exists. */
  mode?: "generate" | "regenerate";
};

export function ReferenceChangePrompt({
  className,
  mode = "generate",
}: ReferenceChangePromptProps) {
  const changePrompt = useReferenceStore((state) => state.changePrompt);
  const setChangePrompt = useReferenceStore((state) => state.setChangePrompt);
  const { isGenerating } = useReferenceStudioGenerate();

  return (
    <div className={cn("space-y-2", className)}>
      <label
        htmlFor="reference-change-prompt"
        className="block text-sm font-medium text-foreground"
      >
        {mode === "regenerate" ? "What should change?" : "Direction (optional)"}
      </label>
      <textarea
        id="reference-change-prompt"
        rows={3}
        maxLength={REFERENCE_USER_PROMPT_MAX_LENGTH}
        disabled={isGenerating}
        value={changePrompt}
        onChange={(event) => setChangePrompt(event.target.value)}
        placeholder={
          mode === "regenerate"
            ? "e.g. warmer light, softer smile, look slightly left…"
            : "Optional notes for this take…"
        }
        className="w-full resize-y rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent disabled:opacity-60"
      />
      <p className="text-xs text-muted">
        {changePrompt.length}/{REFERENCE_USER_PROMPT_MAX_LENGTH}
        {mode === "regenerate"
          ? " · Scene, model, and glasses stay locked unless you ask otherwise."
          : null}
      </p>
    </div>
  );
}
