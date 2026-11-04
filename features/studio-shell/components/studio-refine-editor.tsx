"use client";

import { memo } from "react";
import { StudioChangePrompt } from "@/features/studio-shell/components/studio-change-prompt";

export const StudioRefineEditor = memo(function StudioRefineEditor({
  id,
  value,
  disabled,
  placeholder,
  hint,
  onChange,
}: {
  id: string;
  value: string;
  disabled: boolean;
  placeholder: string;
  hint?: string;
  onChange: (value: string) => void;
}) {
  return (
    <StudioChangePrompt
      id={id}
      value={value}
      disabled={disabled}
      placeholder={placeholder}
      hint={hint}
      onChange={onChange}
    />
  );
});
