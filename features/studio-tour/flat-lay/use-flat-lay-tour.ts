"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import {
  FLAT_LAY_TOUR_STEPS,
  type FlatLayTourSpotlightStep,
} from "@/features/studio-tour/flat-lay/constants";
import { useAdvanceTourToPost } from "@/features/studio-tour/use-advance-tour-to-post";
import { useTourReplayListener } from "@/features/studio-tour/use-tour-replay-listener";
import { useStudioTourController } from "@/features/studio-tour/use-studio-tour-controller";
import { useFlatLayStudioGenerate } from "@/hooks/flat-lay-generations/use-flat-lay-studio-generate";
import { useStudioTourPersistence } from "@/hooks/studio-onboarding/use-studio-tour-persistence";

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
  const { storage, enabled, resetForReplay } =
    useStudioTourPersistence("flat_lay");
  const { step, setStep, skipTour, completeTour, startTourNow } =
    useStudioTourController<FlatLayTourSpotlightStep>({
      storage,
      enabled,
      isBlocked: isGenerating,
    });

  useTourReplayListener("flat_lay", resetForReplay, startTourNow);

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

  const advanceSpotlight = useCallback(() => {
    if (
      step === "idle" ||
      step === "welcome" ||
      step === "done" ||
      step === "completed"
    ) {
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
