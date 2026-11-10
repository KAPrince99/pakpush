"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  selectHasActiveModel,
  selectHasReference,
  useImageReferenceStore,
} from "@/features/image-reference/store/image-reference-store";
import { hasStudioGarmentPhoto } from "@/features/studio-shell/components/studio-garment-trigger";
import {
  IMAGE_REFERENCE_TOUR_STEPS,
  type ImageReferenceTourSpotlightStep,
} from "@/features/studio-tour/image-reference/constants";
import { imageReferenceTourStorage } from "@/features/studio-tour/image-reference/storage";
import { useAdvanceTourToPost } from "@/features/studio-tour/use-advance-tour-to-post";
import { useStudioTourController } from "@/features/studio-tour/use-studio-tour-controller";
import { useImageReferenceStudioGenerate } from "@/hooks/image-reference-generations/use-image-reference-studio-generate";

function nextSpotlightStep(input: {
  hasReference: boolean;
  hasTop: boolean;
  hasBottom: boolean;
  modelStepDone: boolean;
}): ImageReferenceTourSpotlightStep {
  if (!input.hasReference) {
    return "reference";
  }

  if (!input.modelStepDone) {
    return "model";
  }

  if (!input.hasTop) {
    return "top";
  }

  if (!input.hasBottom) {
    return "bottom";
  }

  return "prompt";
}

export function useImageReferenceTour() {
  const hasReference = useImageReferenceStore(selectHasReference);
  const hasModel = useImageReferenceStore(selectHasActiveModel);
  const top = useImageReferenceStore((state) => state.top);
  const bottom = useImageReferenceStore((state) => state.bottom);
  const modelSheetOpen = useImageReferenceStore((state) => state.modelSheetOpen);
  const garmentSheetKind = useImageReferenceStore(
    (state) => state.garmentSheetKind,
  );
  const garmentUploadSheetKind = useImageReferenceStore(
    (state) => state.garmentUploadSheetKind,
  );
  const hasTop = hasStudioGarmentPhoto(top);
  const hasBottom = hasStudioGarmentPhoto(bottom);
  const { hasGeneratedResult, isGenerating } = useImageReferenceStudioGenerate();
  const { step, setStep, completeTour } = useStudioTourController<
    ImageReferenceTourSpotlightStep
  >({
    storage: imageReferenceTourStorage,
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
    if (step === "reference" && hasReference) {
      setStep("model");
      return;
    }

    if (step === "model" && hasModel) {
      setStep(
        nextSpotlightStep({
          hasReference,
          hasTop,
          hasBottom,
          modelStepDone: true,
        }),
      );
      return;
    }

    if (step === "top" && hasTop) {
      setStep(
        nextSpotlightStep({
          hasReference,
          hasTop,
          hasBottom,
          modelStepDone: true,
        }),
      );
      return;
    }

    if (step === "bottom" && hasBottom) {
      setStep("prompt");
    }
  }, [
    hasBottom,
    hasModel,
    hasReference,
    hasTop,
    setStep,
    step,
  ]);

  const startSpotlight = useCallback(() => {
    setStep(
      nextSpotlightStep({
        hasReference,
        hasTop,
        hasBottom,
        modelStepDone: hasModel,
      }),
    );
  }, [hasBottom, hasModel, hasReference, hasTop, setStep]);

  const skipTour = useCallback(() => {
    completeTour();
  }, [completeTour]);

  const finishModel = useCallback(() => {
    setStep(
      nextSpotlightStep({
        hasReference,
        hasTop,
        hasBottom,
        modelStepDone: true,
      }),
    );
  }, [hasBottom, hasReference, hasTop, setStep]);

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
      : IMAGE_REFERENCE_TOUR_STEPS[step];

  const garmentSheetOpen =
    garmentSheetKind !== null || garmentUploadSheetKind !== null;
  const spotlightHidden =
    (step === "model" && modelSheetOpen) ||
    ((step === "top" || step === "bottom") && garmentSheetOpen) ||
    (step === "generate" && generateDismissed) ||
    suppressSpotlight;

  const spotlightAction =
    step === "model"
      ? finishModel
      : step === "prompt"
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
