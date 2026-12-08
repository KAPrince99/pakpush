"use client";

import { VirtualTryOnControls } from "@/features/virtual-try-on/components/virtual-try-on-controls";
import { VirtualTryOnProductSheet } from "@/features/virtual-try-on/components/virtual-try-on-product-sheet";
import { VirtualTryOnResultsCanvas } from "@/features/virtual-try-on/components/virtual-try-on-results-canvas";
import { VirtualTryOnSessionItems } from "@/features/virtual-try-on/components/virtual-try-on-session-items";
import { VirtualTryOnStudioToolbar } from "@/features/virtual-try-on/components/virtual-try-on-studio-toolbar";
import { VirtualTryOnTour } from "@/features/studio-tour/virtual-try-on/virtual-try-on-tour";
import { StudioShell } from "@/features/studio-shell/components/studio-shell";

export function VirtualTryOnWorkspace() {
  return (
    <>
      <StudioShell
        toolbar={<VirtualTryOnStudioToolbar />}
        left={<VirtualTryOnSessionItems />}
        center={<VirtualTryOnResultsCanvas />}
        editor={<VirtualTryOnControls />}
      />
      <VirtualTryOnProductSheet />
      <VirtualTryOnTour />
    </>
  );
}
