"use client";

import { Textarea } from "@/components/ui/textarea";
import { STUDIO_LOCKED_CONTROL_CLASS } from "@/features/studio-shell/constants";

export const STUDIO_CHANGE_PROMPT_MAX_LENGTH = 500;

export function StudioChangePrompt({
  id,
  value,
  disabled = false,
  placeholder,
  hint,
  onChange,
}: {
  id: string;
  value: string;
  disabled?: boolean;
  placeholder: string;
  hint?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="block text-base font-semibold text-foreground"
      >
        What should change?
      </label>
      <Textarea
        id={id}
        rows={4}
        maxLength={STUDIO_CHANGE_PROMPT_MAX_LENGTH}
        disabled={disabled}
        className={disabled ? STUDIO_LOCKED_CONTROL_CLASS : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
      <p className="text-xs text-muted">
        {value.length}/{STUDIO_CHANGE_PROMPT_MAX_LENGTH}
        {hint ? ` · ${hint}` : null}
      </p>
    </div>
  );
}
