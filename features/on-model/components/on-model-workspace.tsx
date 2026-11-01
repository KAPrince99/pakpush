"use client";

import { OnModelControls } from "@/features/on-model/components/on-model-controls";
import { OnModelResultsCanvas } from "@/features/on-model/components/on-model-results-canvas";
import { OnModelStudioColumn } from "@/features/on-model/components/on-model-studio-column";
import { OnModelStudioToolbar } from "@/features/on-model/components/on-model-studio-toolbar";
import { StudioShell } from "@/features/studio-shell/components/studio-shell";

export function OnModelWorkspace() {
  return (
    <StudioShell
      toolbar={<OnModelStudioToolbar />}
      left={<OnModelStudioColumn />}
      center={<OnModelResultsCanvas />}
      editor={<OnModelControls />}
    />
  );
}
