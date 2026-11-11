"use client";

import {
  STUDIO_BACKGROUND_PRESETS,
  type StudioBackgroundPreset,
} from "@/features/studio-shell/generation-options";
import { STUDIO_LOCKED_CONTROL_CLASS } from "@/features/studio-shell/constants";
import { cn } from "@/lib/utils";

export function StudioBackgroundPresets({
  value,
  disabled = false,
  onChange,
  showHeader = true,
  size = "md",
}: {
  value: StudioBackgroundPreset | null;
  disabled?: boolean;
  onChange: (value: StudioBackgroundPreset) => void;
  showHeader?: boolean;
  size?: "md" | "lg";
}) {
  const large = size === "lg";

  return (
    <div className="space-y-2">
      {showHeader ? (
        <div>
          <p className="text-sm font-medium text-foreground">Background</p>
          <p className="mt-1 text-xs text-muted">
            Choose how the studio backdrop should look.
          </p>
        </div>
      ) : null}
      <div
        role="radiogroup"
        aria-label="Background"
        className={cn(
          "grid gap-2",
          large ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5" : "grid-cols-2",
          disabled && STUDIO_LOCKED_CONTROL_CLASS,
        )}
      >
        {STUDIO_BACKGROUND_PRESETS.map((preset) => {
          const selected = value === preset.id;

          return (
            <button
              key={preset.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onChange(preset.id)}
              className={cn(
                "flex items-center border text-left font-medium transition-colors",
                large
                  ? "gap-3 px-4 py-4 text-sm sm:flex-col sm:items-start sm:gap-4"
                  : "gap-3 px-3 py-2.5 text-sm",
                selected
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-surface text-foreground hover:bg-hover",
                disabled ? "cursor-not-allowed" : "cursor-pointer",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "shrink-0 border",
                  large ? "h-14 w-14 sm:h-16 sm:w-16" : "h-8 w-8",
                  selected ? "border-background/40" : "border-border",
                )}
                style={{ backgroundColor: preset.swatch }}
              />
              {preset.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
