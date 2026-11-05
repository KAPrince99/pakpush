"use client";

import { memo } from "react";
import { Check } from "lucide-react";
import {
  selectNeedsOutputChoice,
  useFlatLayStore,
} from "@/features/flat-lay/store/flat-lay-store";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "separate" as const, title: "Separate" },
  { value: "combined" as const, title: "Combined" },
];

export const FlatLayOutputModeChoice = memo(function FlatLayOutputModeChoice() {
  const needsChoice = useFlatLayStore(selectNeedsOutputChoice);
  const outputMode = useFlatLayStore((state) => state.outputMode);
  const setOutputMode = useFlatLayStore((state) => state.setOutputMode);

  if (!needsChoice) {
    return null;
  }

  return (
    <div
      role="radiogroup"
      aria-label="Output mode"
      className="grid grid-cols-2 gap-2"
    >
      {OPTIONS.map((option) => {
        const selected = outputMode === option.value;

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setOutputMode(option.value)}
            className={cn(
              "inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border bg-background text-sm font-medium text-foreground transition-colors hover:bg-hover",
              selected ? "border-emerald-600" : "border-transparent",
            )}
          >
            <span>{option.title}</span>
            {selected ? (
              <Check
                aria-hidden="true"
                strokeWidth={2.5}
                className="h-4 w-4 text-emerald-600"
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
});
