"use client";

import { memo } from "react";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import type { OnModelOutputChoice } from "@/features/on-model/types";
import { cn } from "@/lib/utils";

const CHOICES: { id: OnModelOutputChoice; label: string }[] = [
  { id: "front", label: "Front" },
  { id: "front_and_back", label: "Front and back" },
];

export const OnModelOutputChoiceControl = memo(
  function OnModelOutputChoiceControl() {
    const outputChoice = useOnModelStore((state) => state.outputChoice);
    const setOutputChoice = useOnModelStore((state) => state.setOutputChoice);

    return (
      <div className="space-y-3">
        <div>
          <p className="text-sm font-medium text-foreground">Photos</p>
          <p className="mt-1 text-xs text-muted">
            Front is one full-body photo. Front and back adds a photo from
            behind. Back uploads stay optional.
          </p>
        </div>
        <div role="radiogroup" aria-label="Photos to generate" className="flex gap-2">
          {CHOICES.map((choice) => {
            const selected = outputChoice === choice.id;

            return (
              <button
                key={choice.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setOutputChoice(choice.id)}
                className={cn(
                  "h-10 cursor-pointer border px-4 text-sm font-medium",
                  selected
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-surface text-foreground hover:bg-hover",
                )}
              >
                {choice.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  },
);
