"use client";

import { OnModelBackgroundSheet } from "@/features/on-model/components/on-model-background-sheet";
import { OnModelControls } from "@/features/on-model/components/on-model-controls";
import { OnModelGarmentSheet } from "@/features/on-model/components/on-model-garment-sheet";
import { OnModelModelSheet } from "@/features/on-model/components/on-model-model-sheet";
import { OnModelResultsCanvas } from "@/features/on-model/components/on-model-results-canvas";
import { OnModelStudioColumn } from "@/features/on-model/components/on-model-studio-column";
import { OnModelStudioToolbar } from "@/features/on-model/components/on-model-studio-toolbar";
import { OnModelTour } from "@/features/studio-tour/on-model/on-model-tour";
import { StudioShell } from "@/features/studio-shell/components/studio-shell";

export function OnModelWorkspace() {
  return (
    <>
      <StudioShell
        toolbar={<OnModelStudioToolbar />}
        left={<OnModelStudioColumn />}
        center={<OnModelResultsCanvas />}
        editor={<OnModelControls />}
      />
      <OnModelModelSheet />
      <OnModelGarmentSheet />
      <OnModelBackgroundSheet />
      <OnModelTour />
    </>
  );
}
