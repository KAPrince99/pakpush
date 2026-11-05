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
}: {
  value: StudioBackgroundPreset;
  disabled?: boolean;
  onChange: (value: StudioBackgroundPreset) => void;
  showHeader?: boolean;
}) {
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
          "grid grid-cols-2 gap-2",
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
                "flex items-center gap-3 border px-3 py-2.5 text-left text-sm font-medium transition-colors",
                selected
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-surface text-foreground hover:bg-hover",
                disabled ? "cursor-not-allowed" : "cursor-pointer",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "h-8 w-8 shrink-0 border",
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
