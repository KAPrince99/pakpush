"use client";

import { OnModelResultViews } from "@/features/on-model/components/on-model-result-views";
import { OnModelSessionItems } from "@/features/on-model/components/on-model-session-items";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";

export function OnModelStudioColumn() {
  const showGeneratedViews = useOnModelStore((state) => {
    const pairIsReady =
      state.generationStatus === "completed" &&
      Boolean(state.outputUrl && state.outputBackUrl);
    const backIsGenerating =
      state.generationStatus === "processing" &&
      state.outputChoice === "front_and_back" &&
      Boolean(state.outputUrl) &&
      !state.outputBackUrl;

    return pairIsReady || backIsGenerating;
  });

  if (showGeneratedViews) {
    return <OnModelResultViews />;
  }

  return <OnModelSessionItems />;
}
