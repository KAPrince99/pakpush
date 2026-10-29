"use client";

import { useEffect } from "react";
import { ImageReferenceControls } from "@/features/image-reference/components/image-reference-controls";
import { ImageReferencePhotoCanvas } from "@/features/image-reference/components/image-reference-photo-canvas";
import { ImageReferenceResultsCanvas } from "@/features/image-reference/components/image-reference-results-canvas";
import { ImageReferenceSessionItems } from "@/features/image-reference/components/image-reference-session-items";
import { ImageReferenceStudioLayout } from "@/features/image-reference/components/image-reference-studio-layout";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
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
    <ImageReferenceStudioLayout
      left={<ImageReferenceSessionItems />}
      center={
        view === "results" ? (
          <ImageReferenceResultsCanvas />
        ) : (
          <ImageReferencePhotoCanvas />
        )
      }
      right={<ImageReferenceControls />}
    />
  );
}
