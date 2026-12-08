"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  selectHasPersonPhoto,
  selectHasProduct,
  useVirtualTryOnStore,
} from "@/features/virtual-try-on/store/virtual-try-on-store";
import {
  VIRTUAL_TRY_ON_TOUR_STEPS,
  type VirtualTryOnTourSpotlightStep,
} from "@/features/studio-tour/virtual-try-on/constants";
import { useAdvanceTourToPost } from "@/features/studio-tour/use-advance-tour-to-post";
import { useTourReplayListener } from "@/features/studio-tour/use-tour-replay-listener";
import { useStudioTourController } from "@/features/studio-tour/use-studio-tour-controller";
import { useVirtualTryOnStudioGenerate } from "@/hooks/virtual-try-on-generations/use-virtual-try-on-studio-generate";
import { useStudioTourPersistence } from "@/hooks/studio-onboarding/use-studio-tour-persistence";

const VIRTUAL_TRY_ON_SPOTLIGHT_ORDER = [
  "photo",
  "product",
  "prompt",
  "preview",
  "generate",
] as const satisfies readonly VirtualTryOnTourSpotlightStep[];

function firstIncompleteSpotlightStep(input: {
  hasPhoto: boolean;
  hasProduct: boolean;
}): VirtualTryOnTourSpotlightStep {
  if (!input.hasPhoto) {
    return "photo";
  }

  if (!input.hasProduct) {
    return "product";
  }

  return "prompt";
}

function nextOrderedSpotlightStep(
  step: VirtualTryOnTourSpotlightStep,
): VirtualTryOnTourSpotlightStep | null {
  const index = VIRTUAL_TRY_ON_SPOTLIGHT_ORDER.indexOf(
    step as (typeof VIRTUAL_TRY_ON_SPOTLIGHT_ORDER)[number],
  );
  if (index < 0 || index >= VIRTUAL_TRY_ON_SPOTLIGHT_ORDER.length - 1) {
    return null;
  }

  return VIRTUAL_TRY_ON_SPOTLIGHT_ORDER[index + 1] ?? null;
}

export function useVirtualTryOnTour() {
  const hasPhoto = useVirtualTryOnStore(selectHasPersonPhoto);
  const hasProduct = useVirtualTryOnStore(selectHasProduct);
  const productSheetOpen = useVirtualTryOnStore(
    (state) => state.productSheetOpen,
  );
  const { hasGeneratedResult, isGenerating } = useVirtualTryOnStudioGenerate();
  const { storage, enabled, resetForReplay } =
    useStudioTourPersistence("virtual_try_on");
  const { step, setStep, skipTour, completeTour, startTourNow } =
    useStudioTourController<VirtualTryOnTourSpotlightStep>({
      storage,
      enabled,
      isBlocked: isGenerating,
    });

  useTourReplayListener("virtual_try_on", resetForReplay, startTourNow);

  const { suppressSpotlight } = useAdvanceTourToPost({
    step,
    setStep,
    isGenerating,
    hasGeneratedResult,
  });
  const [generateDismissed, setGenerateDismissed] = useState(false);
  const [previousStep, setPreviousStep] = useState(step);

  if (step !== previousStep) {
    setPreviousStep(step);
    if (step !== "generate") {
      setGenerateDismissed(false);
    }
  }

  useEffect(() => {
    if (step === "photo" && hasPhoto) {
      setStep("product");
      return;
    }

    if (step === "product" && hasProduct) {
      setStep("prompt");
    }
  }, [hasPhoto, hasProduct, setStep, step]);

  const startSpotlight = useCallback(() => {
    setStep(firstIncompleteSpotlightStep({ hasPhoto, hasProduct }));
  }, [hasPhoto, hasProduct, setStep]);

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
      : VIRTUAL_TRY_ON_TOUR_STEPS[step];

  const spotlightHidden =
    (step === "product" && productSheetOpen) ||
    (step === "generate" && generateDismissed) ||
    suppressSpotlight;

  return {
    phase,
    spotlight,
    spotlightHidden,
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
