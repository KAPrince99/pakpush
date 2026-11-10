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
import { onModelTourStorage } from "@/features/studio-tour/on-model/storage";
import { useAdvanceTourToPost } from "@/features/studio-tour/use-advance-tour-to-post";
import { useStudioTourController } from "@/features/studio-tour/use-studio-tour-controller";
import { useOnModelStudioGenerate } from "@/hooks/on-model-generations/use-on-model-studio-generate";

function nextSpotlightStep(input: {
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
  const { step, setStep, completeTour } = useStudioTourController<
    OnModelTourSpotlightStep
  >({
    storage: onModelTourStorage,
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
    if (step === "model" && hasModel) {
      setStep(
        nextSpotlightStep({ hasModel, hasTop, hasBottom, backgroundChosen }),
      );
      return;
    }

    if (step === "top" && hasTop) {
      setStep(
        nextSpotlightStep({ hasModel, hasTop, hasBottom, backgroundChosen }),
      );
      return;
    }

    if (step === "bottom" && hasBottom) {
      setStep(
        nextSpotlightStep({ hasModel, hasTop, hasBottom, backgroundChosen }),
      );
      return;
    }

    if (step === "background" && backgroundChosen) {
      setStep("prompt");
    }
  }, [
    backgroundChosen,
    hasBottom,
    hasModel,
    hasTop,
    setStep,
    step,
  ]);

  const startSpotlight = useCallback(() => {
    setStep(
      nextSpotlightStep({ hasModel, hasTop, hasBottom, backgroundChosen }),
    );
  }, [backgroundChosen, hasBottom, hasModel, hasTop, setStep]);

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
      : ON_MODEL_TOUR_STEPS[step];

  const garmentSheetOpen =
    garmentSheetKind !== null || garmentUploadSheetKind !== null;
  const spotlightHidden =
    (step === "model" && modelSheetOpen) ||
    ((step === "top" || step === "bottom") && garmentSheetOpen) ||
    (step === "background" && backgroundSheetOpen) ||
    (step === "generate" && generateDismissed) ||
    suppressSpotlight;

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
    spotlightHidden,
    spotlightAction,
    spotlightExitAction: step === "post" ? finishPost : undefined,
    startSpotlight,
    skipTour,
  };
}
