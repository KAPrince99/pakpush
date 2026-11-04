"use client";

import { ImageReferenceControls } from "@/features/image-reference/components/image-reference-controls";
import { ImageReferencePhotoCanvas } from "@/features/image-reference/components/image-reference-photo-canvas";
import { ImageReferenceResultsCanvas } from "@/features/image-reference/components/image-reference-results-canvas";
import { ImageReferenceSessionItems } from "@/features/image-reference/components/image-reference-session-items";
import { ImageReferenceStudioToolbar } from "@/features/image-reference/components/image-reference-studio-toolbar";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { StudioShell } from "@/features/studio-shell/components/studio-shell";
import { StudioStage } from "@/features/studio-shell/components/studio-stage";

export function ImageReferenceWorkspace() {
  const view = useImageReferenceStore((state) => state.view);

  return (
    <StudioShell
      toolbar={<ImageReferenceStudioToolbar />}
      left={<ImageReferenceSessionItems />}
      center={
        <StudioStage
          view={view}
          studio={<ImageReferencePhotoCanvas />}
          results={<ImageReferenceResultsCanvas />}
        />
      }
      editor={<ImageReferenceControls />}
    />
  );
}
