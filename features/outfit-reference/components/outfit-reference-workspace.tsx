"use client";

import { OutfitControls } from "@/features/outfit-reference/components/outfit-controls";
import { OutfitPhotoCanvas } from "@/features/outfit-reference/components/outfit-photo-canvas";
import { OutfitResultsCanvas } from "@/features/outfit-reference/components/outfit-results-canvas";
import { OutfitSessionItems } from "@/features/outfit-reference/components/outfit-session-items";
import { OutfitStudioLayout } from "@/features/outfit-reference/components/outfit-studio-layout";
import { useOutfitReferenceStore } from "@/features/outfit-reference/store/outfit-reference-store";

export function OutfitReferenceWorkspace() {
  const view = useOutfitReferenceStore((state) => state.view);

  return (
    <OutfitStudioLayout
      left={<OutfitSessionItems />}
      center={
        view === "results" ? <OutfitResultsCanvas /> : <OutfitPhotoCanvas />
      }
      right={<OutfitControls />}
    />
  );
}
