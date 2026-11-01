"use client";

import { memo } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  IMAGE_REFERENCE_CHANGE_PROMPT_MAX_LENGTH,
  IMAGE_REFERENCE_NEXT_ACTIONS,
} from "@/features/image-reference/constants";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { STUDIO_LOCKED_CONTROL_CLASS } from "@/features/studio-shell/constants";

type OnModelRefineEditorProps = {
  isGenerating: boolean;
};

export const OnModelRefineEditor = memo(function OnModelRefineEditor({
  isGenerating,
}: OnModelRefineEditorProps) {
  const changePrompt = useOnModelStore((state) => state.changePrompt);
  const setChangePrompt = useOnModelStore((state) => state.setChangePrompt);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <label
          htmlFor="on-model-change-prompt"
          className="block text-base font-semibold text-foreground"
        >
          What should change?
        </label>
        <Textarea
          id="on-model-change-prompt"
          rows={4}
          maxLength={IMAGE_REFERENCE_CHANGE_PROMPT_MAX_LENGTH}
          disabled={isGenerating}
          className={isGenerating ? STUDIO_LOCKED_CONTROL_CLASS : undefined}
          value={changePrompt}
          onChange={(event) => setChangePrompt(event.target.value)}
          placeholder="e.g. warmer light, a closer crop…"
        />
        <p className="text-xs text-muted">
          {changePrompt.length}/{IMAGE_REFERENCE_CHANGE_PROMPT_MAX_LENGTH}
        </p>
      </div>
      <div className="space-y-3">
        <div>
          <p className="text-base font-semibold text-foreground">Next</p>
          <p className="mt-1 text-xs text-muted">Choose a next step.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {IMAGE_REFERENCE_NEXT_ACTIONS.map((label) => (
            <Button
              key={label}
              type="button"
              variant="secondary"
              disabled={isGenerating}
              className={isGenerating ? STUDIO_LOCKED_CONTROL_CLASS : undefined}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
});
