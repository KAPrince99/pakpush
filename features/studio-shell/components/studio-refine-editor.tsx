"use client";

import { memo } from "react";
import { StudioChangePrompt } from "@/features/studio-shell/components/studio-change-prompt";

export const StudioRefineEditor = memo(function StudioRefineEditor({
  id,
  value,
  disabled,
  label,
  placeholder,
  onChange,
}: {
  id: string;
  value: string;
  disabled: boolean;
  label?: string;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  return (
    <StudioChangePrompt
      id={id}
      value={value}
      disabled={disabled}
      label={label}
      placeholder={placeholder}
      onChange={onChange}
    />
  );
});
