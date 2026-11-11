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

const FLAT_LAY_SPOTLIGHT_ORDER = [
  "upload",
  "background",
  "prompt",
  "preview",
  "generate",
] as const satisfies readonly FlatLayTourSpotlightStep[];

function firstIncompleteSpotlightStep(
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

function nextOrderedSpotlightStep(
  step: FlatLayTourSpotlightStep,
): FlatLayTourSpotlightStep | null {
  const index = FLAT_LAY_SPOTLIGHT_ORDER.indexOf(
    step as (typeof FLAT_LAY_SPOTLIGHT_ORDER)[number],
  );
  if (index < 0 || index >= FLAT_LAY_SPOTLIGHT_ORDER.length - 1) {
    return null;
  }

  return FLAT_LAY_SPOTLIGHT_ORDER[index + 1] ?? null;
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
      setStep("background");
      return;
    }

    if (step === "background" && backgroundChosen) {
      setStep("prompt");
    }
  }, [backgroundChosen, photoCount, setStep, step]);

  const startSpotlight = useCallback(() => {
    setStep(firstIncompleteSpotlightStep(photoCount, backgroundChosen));
  }, [backgroundChosen, photoCount, setStep]);

  const skipTour = useCallback(() => {
    completeTour();
  }, [completeTour]);

  const advanceSpotlight = useCallback(() => {
    if (step === "idle" || step === "welcome" || step === "done" || step === "completed") {
      return;
    }

    if (step === "generate") {
      setGenerateDismissed(true);
      return;
    }

    const next = nextOrderedSpotlightStep(step);
    if (next) {
      setStep(next);
    }
  }, [setStep, step]);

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

  return {
    phase,
    spotlight,
    spotlightHidden:
      (step === "background" && backgroundSheetOpen) ||
      (step === "generate" && generateDismissed) ||
      suppressSpotlight,
    spotlightAction:
      step === "idle" ||
      step === "welcome" ||
      step === "done" ||
      step === "completed" ||
      step === "post"
        ? undefined
        : advanceSpotlight,
    spotlightExitAction: step === "post" ? finishPost : undefined,
    startSpotlight,
    skipTour,
  };
}
