"use client";

import { memo } from "react";
import { Textarea } from "@/components/ui/textarea";
import { FLAT_LAY_CHANGE_PROMPT_MAX_LENGTH } from "@/features/flat-lay/constants";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import { STUDIO_LOCKED_CONTROL_CLASS } from "@/features/studio-shell/constants";

type FlatLayRefineEditorProps = {
  isGenerating: boolean;
};

export const FlatLayRefineEditor = memo(function FlatLayRefineEditor({
  isGenerating,
}: FlatLayRefineEditorProps) {
  const changePrompt = useFlatLayStore((state) => state.changePrompt);
  const setChangePrompt = useFlatLayStore((state) => state.setChangePrompt);

  return (
    <div className="space-y-2">
      <label
        htmlFor="flat-lay-change-prompt"
        className="block text-base font-semibold text-foreground"
      >
        What should change?
      </label>
      <Textarea
        id="flat-lay-change-prompt"
        rows={4}
        maxLength={FLAT_LAY_CHANGE_PROMPT_MAX_LENGTH}
        disabled={isGenerating}
        className={isGenerating ? STUDIO_LOCKED_CONTROL_CLASS : undefined}
        value={changePrompt}
        onChange={(event) => setChangePrompt(event.target.value)}
        placeholder="e.g. softer shadows, tighter crop…"
      />
      <p className="text-xs text-muted">
        {changePrompt.length}/{FLAT_LAY_CHANGE_PROMPT_MAX_LENGTH}
      </p>
    </div>
  );
});
