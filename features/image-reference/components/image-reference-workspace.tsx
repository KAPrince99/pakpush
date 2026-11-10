"use client";

import { ImageReferenceControls } from "@/features/image-reference/components/image-reference-controls";
import { ImageReferenceGarmentSheet } from "@/features/image-reference/components/image-reference-garment-sheet";
import { ImageReferenceModelSheet } from "@/features/image-reference/components/image-reference-model-sheet";
import { ImageReferenceResultsCanvas } from "@/features/image-reference/components/image-reference-results-canvas";
import { ImageReferenceSessionItems } from "@/features/image-reference/components/image-reference-session-items";
import { ImageReferenceStudioToolbar } from "@/features/image-reference/components/image-reference-studio-toolbar";
import { ImageReferenceTour } from "@/features/studio-tour/image-reference/image-reference-tour";
import { StudioShell } from "@/features/studio-shell/components/studio-shell";

export function ImageReferenceWorkspace() {
  return (
    <>
      <StudioShell
        toolbar={<ImageReferenceStudioToolbar />}
        left={<ImageReferenceSessionItems />}
        center={<ImageReferenceResultsCanvas />}
        editor={<ImageReferenceControls />}
      />
      <ImageReferenceModelSheet />
      <ImageReferenceGarmentSheet />
      <ImageReferenceTour />
    </>
  );
}
