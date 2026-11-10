"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import {
  FLAT_LAY_TOUR_STEPS,
  FLAT_LAY_TOUR_STORAGE_KEY,
  type FlatLayTourSpotlightStep,
} from "@/features/studio-tour/flat-lay/constants";
import { createTourStorage } from "@/features/studio-tour/storage";
import { useAdvanceTourToPost } from "@/features/studio-tour/use-advance-tour-to-post";
import { useStudioTourController } from "@/features/studio-tour/use-studio-tour-controller";
import { useFlatLayStudioGenerate } from "@/hooks/flat-lay-generations/use-flat-lay-studio-generate";

const flatLayTourStorage = createTourStorage({
  key: FLAT_LAY_TOUR_STORAGE_KEY,
});

function nextSpotlightStep(
  photoCount: number,
  backgroundChosen: boolean,
): FlatLayTourSpotlightStep {
  if (photoCount < 1) {
    return "upload";
  }

  if (!backgroundChosen) {
    return "background";
  }

  return "prompt";
}

export function useFlatLayTour() {
  const photoCount = useFlatLayStore((state) => state.productPhotos.length);
  const backgroundChosen = useFlatLayStore((state) => state.backgroundChosen);
  const backgroundSheetOpen = useFlatLayStore(
    (state) => state.backgroundSheetOpen,
  );
  const { hasGeneratedResult, isGenerating } = useFlatLayStudioGenerate();
  const { step, setStep, completeTour } = useStudioTourController<
    FlatLayTourSpotlightStep
  >({
    storage: flatLayTourStorage,
    isBlocked: isGenerating,
  });
  const { suppressSpotlight } = useAdvanceTourToPost({
    step,
    setStep,
    isGenerating,
    hasGeneratedResult,
  });
  const [generateDismissed, setGenerateDismissed] = useState(false);

  useEffect(() => {
    if (step !== "generate") {
      setGenerateDismissed(false);
    }
  }, [step]);

  useEffect(() => {
    if (step === "upload" && photoCount >= 1) {
      setStep(nextSpotlightStep(photoCount, backgroundChosen));
      return;
    }

    if (step === "background" && backgroundChosen) {
      setStep("prompt");
    }
  }, [backgroundChosen, photoCount, setStep, step]);

  const startSpotlight = useCallback(() => {
    setStep(nextSpotlightStep(photoCount, backgroundChosen));
  }, [backgroundChosen, photoCount, setStep]);

  const skipTour = useCallback(() => {
    completeTour();
  }, [completeTour]);

  const finishPrompt = useCallback(() => {
    setStep("preview");
  }, [setStep]);

  const finishPreview = useCallback(() => {
    setStep("generate");
  }, [setStep]);

  const finishGenerate = useCallback(() => {
    setGenerateDismissed(true);
  }, []);

  const finishPost = useCallback(() => {
    completeTour();
  }, [completeTour]);

  const phase = useMemo(() => {
    if (
      step === "idle" ||
      step === "welcome" ||
      step === "done" ||
      step === "completed"
    ) {
      return step;
    }

    return "spotlight" as const;
  }, [step]);

  const spotlight =
    step === "idle" ||
    step === "welcome" ||
    step === "done" ||
    step === "completed"
      ? null
      : FLAT_LAY_TOUR_STEPS[step];

  const spotlightAction =
    step === "prompt"
      ? finishPrompt
      : step === "preview"
        ? finishPreview
        : step === "generate"
          ? finishGenerate
          : undefined;

  return {
    phase,
    spotlight,
    spotlightHidden:
      (step === "background" && backgroundSheetOpen) ||
      (step === "generate" && generateDismissed) ||
      suppressSpotlight,
    spotlightAction,
    spotlightExitAction: step === "post" ? finishPost : undefined,
    startSpotlight,
    skipTour,
  };
}
