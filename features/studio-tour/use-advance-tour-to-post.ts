"use client";

import { useEffect, useRef } from "react";
import { STUDIO_TOUR_POST_DELAY_MS } from "@/features/studio-tour/constants";

type UseAdvanceTourToPostInput = {
  step: string;
  // Accept React setState (and wrappers); called only with "post".
  setStep: (step: "post") => void;
  isGenerating: boolean;
  hasGeneratedResult: boolean;
};

/**
 * After a generation finishes with a result during an active spotlight tour,
 * wait briefly then move the spotlight to Post to socials.
 * Returns `suppressSpotlight` so the previous tip stays hidden during the wait.
 */
export function useAdvanceTourToPost({
  step,
  setStep,
  isGenerating,
  hasGeneratedResult,
}: UseAdvanceTourToPostInput) {
  const wasGeneratingRef = useRef(false);
  const setStepRef = useRef(setStep);
  setStepRef.current = setStep;

  if (isGenerating) {
    wasGeneratingRef.current = true;
  }

  useEffect(() => {
    if (
      step === "idle" ||
      step === "welcome" ||
      step === "completed" ||
      step === "post"
    ) {
      wasGeneratingRef.current = false;
      return;
    }

    if (isGenerating) {
      return;
    }

    const shouldAdvance =
      hasGeneratedResult &&
      (wasGeneratingRef.current || step === "generate");

    if (!shouldAdvance) {
      return;
    }

    const timer = window.setTimeout(() => {
      wasGeneratingRef.current = false;
      setStepRef.current("post");
    }, STUDIO_TOUR_POST_DELAY_MS);

    return () => window.clearTimeout(timer);
    // setStep is read from a ref so render-unstable wrappers cannot reset the timer.
  }, [hasGeneratedResult, isGenerating, step]);

  const suppressSpotlight =
    isGenerating ||
    (hasGeneratedResult &&
      step !== "post" &&
      step !== "completed" &&
      (wasGeneratingRef.current || step === "generate"));

  return { suppressSpotlight };
}
