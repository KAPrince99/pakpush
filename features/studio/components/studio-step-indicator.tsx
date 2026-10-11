"use client";

import { STUDIO_STEPS, type StudioStepId } from "@/features/studio/constants";
import { useStudioStore } from "@/features/studio/store/studio-store";
import { cn } from "@/lib/utils";

export function StudioStepIndicator() {
  const activeStep = useStudioStore((state) => state.activeStep);
  const setActiveStep = useStudioStore((state) => state.setActiveStep);

  return (
    <nav
      aria-label="Studio steps"
      className="border-b border-border bg-background/80"
    >
      <ol className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:gap-3 sm:px-6">
        {STUDIO_STEPS.map((step, index) => {
          const isActive = activeStep === step.id;
          const stepNumber = index + 1;

          return (
            <li key={step.id} className="flex flex-1 items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveStep(step.id as StudioStepId)}
                aria-current={isActive ? "step" : undefined}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                  isActive
                    ? "border-accent bg-surface shadow-sm"
                    : "border-transparent bg-transparent hover:border-border hover:bg-surface",
                )}
              >
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-hover text-muted",
                  )}
                >
                  {stepNumber}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{step.label}</span>
                  <span className="hidden truncate text-xs text-muted xl:block">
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
