"use client";

import {
  REFERENCE_STEPS,
  type ReferenceStepId,
} from "@/features/reference/constants";
import { useReferenceStore } from "@/features/reference/store/reference-store";
import { cn } from "@/lib/utils";

export function ReferenceStepIndicator() {
  const activeStep = useReferenceStore((state) => state.activeStep);
  const setActiveStep = useReferenceStore((state) => state.setActiveStep);

  return (
    <nav
      aria-label="Reference studio steps"
      className="border-b border-zinc-200 bg-zinc-50/80 dark:border-zinc-800 dark:bg-zinc-950/80"
    >
      <ol className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:gap-3 sm:px-6">
        {REFERENCE_STEPS.map((step, index) => {
          const isActive = activeStep === step.id;
          const stepNumber = index + 1;

          return (
            <li key={step.id} className="flex flex-1 items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveStep(step.id as ReferenceStepId)}
                aria-current={isActive ? "step" : undefined}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                  isActive
                    ? "border-zinc-900 bg-white shadow-sm dark:border-zinc-100 dark:bg-zinc-900"
                    : "border-transparent bg-transparent hover:border-zinc-200 hover:bg-white dark:hover:border-zinc-800 dark:hover:bg-zinc-900",
                )}
              >
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                    isActive
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                      : "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
                  )}
                >
                  {stepNumber}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium">
                    {step.label}
                  </span>
                  <span className="hidden truncate text-xs text-zinc-500 dark:text-zinc-400 sm:block">
                    {step.description}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
