"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { hasOnModelGarmentPhoto } from "@/features/on-model/garment-ready";
import {
  selectHasActiveModel,
  useOnModelStore,
} from "@/features/on-model/store/on-model-store";
import {
  ON_MODEL_TOUR_STEPS,
  type OnModelTourSpotlightStep,
} from "@/features/studio-tour/on-model/constants";
import { useAdvanceTourToPost } from "@/features/studio-tour/use-advance-tour-to-post";
import { useTourReplayListener } from "@/features/studio-tour/use-tour-replay-listener";
import { useStudioTourController } from "@/features/studio-tour/use-studio-tour-controller";
import { useOnModelStudioGenerate } from "@/hooks/on-model-generations/use-on-model-studio-generate";
import { useStudioTourPersistence } from "@/hooks/studio-onboarding/use-studio-tour-persistence";

const ON_MODEL_SPOTLIGHT_ORDER = [
  "model",
  "top",
  "bottom",
  "background",
  "prompt",
  "preview",
  "generate",
] as const satisfies readonly OnModelTourSpotlightStep[];

function firstIncompleteSpotlightStep(input: {
  hasModel: boolean;
  hasTop: boolean;
  hasBottom: boolean;
  backgroundChosen: boolean;
}): OnModelTourSpotlightStep {
  if (!input.hasModel) {
    return "model";
  }

  if (!input.hasTop) {
    return "top";
  }

  if (!input.hasBottom) {
    return "bottom";
  }

  if (!input.backgroundChosen) {
    return "background";
  }

  return "prompt";
}

function nextOrderedSpotlightStep(
  step: OnModelTourSpotlightStep,
): OnModelTourSpotlightStep | null {
  const index = ON_MODEL_SPOTLIGHT_ORDER.indexOf(
    step as (typeof ON_MODEL_SPOTLIGHT_ORDER)[number],
  );
  if (index < 0 || index >= ON_MODEL_SPOTLIGHT_ORDER.length - 1) {
    return null;
  }

  return ON_MODEL_SPOTLIGHT_ORDER[index + 1] ?? null;
}

export function useOnModelTour() {
  const hasModel = useOnModelStore(selectHasActiveModel);
  const top = useOnModelStore((state) => state.top);
  const bottom = useOnModelStore((state) => state.bottom);
  const backgroundChosen = useOnModelStore((state) => state.backgroundChosen);
  const backgroundSheetOpen = useOnModelStore(
    (state) => state.backgroundSheetOpen,
  );
  const modelSheetOpen = useOnModelStore((state) => state.modelSheetOpen);
  const garmentSheetKind = useOnModelStore((state) => state.garmentSheetKind);
  const garmentUploadSheetKind = useOnModelStore(
    (state) => state.garmentUploadSheetKind,
  );
  const hasTop = hasOnModelGarmentPhoto(top);
  const hasBottom = hasOnModelGarmentPhoto(bottom);
  const { hasGeneratedResult, isGenerating } = useOnModelStudioGenerate();
  const { storage, enabled, resetForReplay } =
    useStudioTourPersistence("on_model");
  const { step, setStep, skipTour, completeTour, startTourNow } =
    useStudioTourController<OnModelTourSpotlightStep>({
      storage,
      enabled,
      isBlocked: isGenerating,
    });

  useTourReplayListener("on_model", resetForReplay, startTourNow);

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
    if (step === "model" && hasModel) {
      setStep("top");
      return;
    }

    if (step === "top" && hasTop) {
      setStep("bottom");
      return;
    }

    if (step === "bottom" && hasBottom) {
      setStep("background");
      return;
    }

    if (step === "background" && backgroundChosen) {
      setStep("prompt");
    }
  }, [backgroundChosen, hasBottom, hasModel, hasTop, setStep, step]);

  const startSpotlight = useCallback(() => {
    setStep(
      firstIncompleteSpotlightStep({
        hasModel,
        hasTop,
        hasBottom,
        backgroundChosen,
      }),
    );
  }, [backgroundChosen, hasBottom, hasModel, hasTop, setStep]);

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
      : ON_MODEL_TOUR_STEPS[step];

  const garmentSheetOpen =
    garmentSheetKind !== null || garmentUploadSheetKind !== null;
  const spotlightHidden =
    (step === "model" && modelSheetOpen) ||
    ((step === "top" || step === "bottom") && garmentSheetOpen) ||
    (step === "background" && backgroundSheetOpen) ||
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
