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
        className="block text-sm font-medium text-zinc-900 dark:text-zinc-100"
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
        className="w-full resize-y rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-400 disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-600"
      />
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        {changePrompt.length}/{REFERENCE_USER_PROMPT_MAX_LENGTH}
        {mode === "regenerate"
          ? " · Scene, model, and glasses stay locked unless you ask otherwise."
          : null}
      </p>
    </div>
  );
}
