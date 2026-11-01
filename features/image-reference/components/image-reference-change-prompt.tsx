"use client";

import { Textarea } from "@/components/ui/textarea";
import { IMAGE_REFERENCE_CHANGE_PROMPT_MAX_LENGTH } from "@/features/image-reference/constants";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";

type ImageReferenceChangePromptProps = {
  disabled?: boolean;
  className?: string;
};

export function ImageReferenceChangePrompt({
  disabled = false,
  className,
}: ImageReferenceChangePromptProps) {
  const changePrompt = useImageReferenceStore((state) => state.changePrompt);
  const setChangePrompt = useImageReferenceStore(
    (state) => state.setChangePrompt,
  );

  return (
    <div className="space-y-2">
      <label
        htmlFor="image-reference-change-prompt"
        className="block text-base font-semibold text-foreground"
      >
        What should change?
      </label>
      <Textarea
        id="image-reference-change-prompt"
        rows={4}
        maxLength={IMAGE_REFERENCE_CHANGE_PROMPT_MAX_LENGTH}
        disabled={disabled}
        className={className}
        value={changePrompt}
        onChange={(event) => setChangePrompt(event.target.value)}
        placeholder="e.g. warmer light, use the back of the top…"
      />
      <p className="text-xs text-muted">
        {changePrompt.length}/{IMAGE_REFERENCE_CHANGE_PROMPT_MAX_LENGTH} · Scene
        stays locked unless you ask otherwise.
      </p>
    </div>
  );
}
