"use client";

import { StudioPromptInput } from "@/features/studio-shell/components/studio-prompt-input";
import { STUDIO_GENERATION_NOTE_MAX_LENGTH } from "@/features/studio-shell/generation-options";

export function StudioGenerationNote({
  id,
  value,
  disabled = false,
  label = "Describe the image you want",
  placeholder = "Describe the image you want (optional)",
  onChange,
}: {
  id: string;
  value: string;
  disabled?: boolean;
  label?: string;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  return (
    <StudioPromptInput
      id={id}
      value={value}
      disabled={disabled}
      maxLength={STUDIO_GENERATION_NOTE_MAX_LENGTH}
      label={label}
      placeholder={placeholder}
      onChange={onChange}
    />
  );
}
