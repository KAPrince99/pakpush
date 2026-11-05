"use client";

import { Textarea } from "@/components/ui/textarea";
import { STUDIO_LOCKED_CONTROL_CLASS } from "@/features/studio-shell/constants";
import { cn } from "@/lib/utils";

export function StudioPromptInput({
  id,
  value,
  disabled = false,
  maxLength,
  placeholder,
  label,
  onChange,
}: {
  id: string;
  value: string;
  disabled?: boolean;
  maxLength: number;
  placeholder: string;
  label: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Textarea
        id={id}
        rows={6}
        maxLength={maxLength}
        disabled={disabled}
        className={cn(
          "min-h-40 resize-none rounded-2xl border border-border bg-background px-4 py-4 text-sm leading-relaxed shadow-none outline-none ring-0 transition-[border-color,box-shadow] duration-200 placeholder:text-muted",
          "hover:border-accent/45 hover:shadow-[0_0_0_2px_color-mix(in_srgb,var(--accent)_10%,transparent),0_0_16px_color-mix(in_srgb,var(--accent)_12%,transparent)]",
          "focus:border-accent/55 focus:shadow-[0_0_0_2px_color-mix(in_srgb,var(--accent)_12%,transparent),0_0_18px_color-mix(in_srgb,var(--accent)_14%,transparent)] focus:ring-0",
          disabled && STUDIO_LOCKED_CONTROL_CLASS,
        )}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}
