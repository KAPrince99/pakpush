"use client";

import { useEffect } from "react";
import { ImageReferenceControls } from "@/features/image-reference/components/image-reference-controls";
import { ImageReferencePhotoCanvas } from "@/features/image-reference/components/image-reference-photo-canvas";
import { ImageReferenceResultsCanvas } from "@/features/image-reference/components/image-reference-results-canvas";
import { ImageReferenceSessionItems } from "@/features/image-reference/components/image-reference-session-items";
import { ImageReferenceStudioToolbar } from "@/features/image-reference/components/image-reference-studio-toolbar";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { StudioShell } from "@/features/studio-shell/components/studio-shell";
import { StudioStage } from "@/features/studio-shell/components/studio-stage";
import { getLatestLibraryImageQuery } from "@/server/queries/library/get-latest-library-image";

export function ImageReferenceWorkspace() {
  const view = useImageReferenceStore((state) => state.view);

  useEffect(() => {
    let active = true;

    void getLatestLibraryImageQuery().then((url) => {
      if (active && url) {
        useImageReferenceStore.getState().setMockOutputUrl(url);
      }
    });

    return () => {
      active = false;
      useImageReferenceStore.getState().cancelMockGeneration();
    };
  }, []);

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
