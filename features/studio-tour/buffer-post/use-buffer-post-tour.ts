"use client";

import { useCallback, useMemo } from "react";
import {
  BUFFER_POST_TOUR_COMPLETION,
  BUFFER_POST_TOUR_STEP_ORDER,
  BUFFER_POST_TOUR_STEPS,
  type BufferPostTourSpotlightStep,
} from "@/features/studio-tour/buffer-post/constants";
import { useTourReplayListener } from "@/features/studio-tour/use-tour-replay-listener";
import { useStudioTourController } from "@/features/studio-tour/use-studio-tour-controller";
import { useStudioTourPersistence } from "@/hooks/studio-onboarding/use-studio-tour-persistence";

function nextStep(
  step: BufferPostTourSpotlightStep,
): BufferPostTourSpotlightStep | null {
  const index = BUFFER_POST_TOUR_STEP_ORDER.indexOf(step);
  if (index < 0 || index >= BUFFER_POST_TOUR_STEP_ORDER.length - 1) {
    return null;
  }

  return BUFFER_POST_TOUR_STEP_ORDER[index + 1] ?? null;
}

export function useBufferPostTour(spotlightHidden = false) {
  const { storage, enabled, resetForReplay } =
    useStudioTourPersistence("buffer_post");
  const { step, setStep, skipTour, completeTour, startTourNow } =
    useStudioTourController<BufferPostTourSpotlightStep>({
      storage,
      enabled,
      startStep: "images",
    });

  useTourReplayListener("buffer_post", resetForReplay, startTourNow);

  const finishTour = useCallback(() => {
    completeTour();
  }, [completeTour]);

  const advance = useCallback(() => {
    if (
      step === "idle" ||
      step === "welcome" ||
      step === "done" ||
      step === "completed"
    ) {
      return;
    }

    const following = nextStep(step);
    if (!following) {
      setStep("done");
      return;
    }

    setStep(following);
  }, [setStep, step]);

  const phase = useMemo(() => {
    if (
      step === "idle" ||
      step === "welcome" ||
      step === "done" ||
      step === "completed"
    ) {
      return step === "welcome" ? ("idle" as const) : step;
    }

    return "spotlight" as const;
  }, [step]);

  const spotlight =
    step === "idle" ||
    step === "welcome" ||
    step === "done" ||
    step === "completed"
      ? null
      : BUFFER_POST_TOUR_STEPS[step];

  return {
    phase,
    completion: BUFFER_POST_TOUR_COMPLETION,
    spotlight,
    spotlightHidden,
    spotlightAction: spotlight ? advance : undefined,
    completionAction: step === "done" ? finishTour : undefined,
    skipTour,
  };
}
