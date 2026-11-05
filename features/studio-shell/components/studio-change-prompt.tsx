"use client";

import { StudioPromptInput } from "@/features/studio-shell/components/studio-prompt-input";

export const STUDIO_CHANGE_PROMPT_MAX_LENGTH = 500;

export function StudioChangePrompt({
  id,
  value,
  disabled = false,
  label = "Describe what you want to change",
  placeholder = "Describe what you want to change (optional)",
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
      maxLength={STUDIO_CHANGE_PROMPT_MAX_LENGTH}
      label={label}
      placeholder={placeholder}
      onChange={onChange}
    />
  );
}
