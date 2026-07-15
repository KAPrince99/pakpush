"use client";

import { useModelStudioGenerate } from "@/hooks/model-generations/use-model-studio-generate";
import { MODEL_GENERATION_USER_PROMPT_MAX_LENGTH } from "@/schemas/model-generation/model-generation.schema";
import { useModelGenerationStore } from "@/features/model-generation/store/model-generation-store";
import { cn } from "@/lib/utils";

type ModelGenerationChangePromptProps = {
  className?: string;
  mode?: "generate" | "regenerate";
};

export function ModelGenerationChangePrompt({
  className,
  mode = "generate",
}: ModelGenerationChangePromptProps) {
  const changePrompt = useModelGenerationStore((state) => state.changePrompt);
  const setChangePrompt = useModelGenerationStore(
    (state) => state.setChangePrompt,
  );
  const { isGenerating } = useModelStudioGenerate();

  return (
    <div className={cn("space-y-2", className)}>
      <label
        htmlFor="model-generation-change-prompt"
        className="block text-sm font-medium text-zinc-900 dark:text-zinc-100"
      >
        {mode === "regenerate" ? "What should change?" : "Direction (optional)"}
      </label>
      <textarea
        id="model-generation-change-prompt"
        rows={3}
        maxLength={MODEL_GENERATION_USER_PROMPT_MAX_LENGTH}
        disabled={isGenerating}
        value={changePrompt}
        onChange={(event) => setChangePrompt(event.target.value)}
        placeholder={
          mode === "regenerate"
            ? "e.g. softer smile, warmer skin, hair a bit fuller…"
            : "Optional notes for this portrait…"
        }
        className="w-full resize-y rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-400 disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-600"
      />
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        {changePrompt.length}/{MODEL_GENERATION_USER_PROMPT_MAX_LENGTH}
        {mode === "regenerate"
          ? " · Identity and catalog studio style stay locked unless you ask otherwise."
          : null}
      </p>
    </div>
  );
}
