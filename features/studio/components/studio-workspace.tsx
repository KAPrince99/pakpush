"use client";

import { StudioCanvas } from "@/features/studio/components/studio-canvas";
import { StudioSidePanel } from "@/features/studio/components/studio-side-panel";
import { StudioStepIndicator } from "@/features/studio/components/studio-step-indicator";

export function StudioWorkspace() {
  return (
    <div className="flex flex-1 flex-col">
      <StudioStepIndicator />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:py-8">
        <StudioCanvas />
        <StudioSidePanel />
      </div>
    </div>
  );
}
