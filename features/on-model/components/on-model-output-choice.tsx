"use client";

import { memo } from "react";
import { Check } from "lucide-react";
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
      <div
        role="radiogroup"
        aria-label="Photos to generate"
        className="grid grid-cols-2 gap-2"
      >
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
                "inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border bg-background text-sm font-medium text-foreground transition-colors hover:bg-hover",
                selected ? "border-emerald-600" : "border-transparent",
              )}
            >
              <span>{choice.label}</span>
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
  },
);
