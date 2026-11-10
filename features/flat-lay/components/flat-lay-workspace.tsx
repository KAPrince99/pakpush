"use client";

import { FlatLayBackgroundSheet } from "@/features/flat-lay/components/flat-lay-background-sheet";
import { FlatLayControls } from "@/features/flat-lay/components/flat-lay-controls";
import { FlatLayResultsCanvas } from "@/features/flat-lay/components/flat-lay-results-canvas";
import { FlatLayStudioColumn } from "@/features/flat-lay/components/flat-lay-studio-column";
import { FlatLayStudioToolbar } from "@/features/flat-lay/components/flat-lay-studio-toolbar";
import { FlatLayTour } from "@/features/studio-tour/flat-lay/flat-lay-tour";
import { StudioShell } from "@/features/studio-shell/components/studio-shell";

export function FlatLayWorkspace() {
  return (
    <>
      <StudioShell
        toolbar={<FlatLayStudioToolbar />}
        left={<FlatLayStudioColumn />}
        center={<FlatLayResultsCanvas />}
        editor={<FlatLayControls />}
      />
      <FlatLayBackgroundSheet />
      <FlatLayTour />
    </>
  );
}
