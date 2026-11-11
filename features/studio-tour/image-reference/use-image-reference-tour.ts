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
import { useAdvanceTourToPost } from "@/features/studio-tour/use-advance-tour-to-post";
import { useTourReplayListener } from "@/features/studio-tour/use-tour-replay-listener";
import { useStudioTourController } from "@/features/studio-tour/use-studio-tour-controller";
import { useImageReferenceStudioGenerate } from "@/hooks/image-reference-generations/use-image-reference-studio-generate";
import { useStudioTourPersistence } from "@/hooks/studio-onboarding/use-studio-tour-persistence";

const IMAGE_REFERENCE_SPOTLIGHT_ORDER = [
  "reference",
  "model",
  "top",
  "bottom",
  "prompt",
  "preview",
  "generate",
] as const satisfies readonly ImageReferenceTourSpotlightStep[];

function firstIncompleteSpotlightStep(input: {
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

function nextOrderedSpotlightStep(
  step: ImageReferenceTourSpotlightStep,
): ImageReferenceTourSpotlightStep | null {
  const index = IMAGE_REFERENCE_SPOTLIGHT_ORDER.indexOf(
    step as (typeof IMAGE_REFERENCE_SPOTLIGHT_ORDER)[number],
  );
  if (index < 0 || index >= IMAGE_REFERENCE_SPOTLIGHT_ORDER.length - 1) {
    return null;
  }

  return IMAGE_REFERENCE_SPOTLIGHT_ORDER[index + 1] ?? null;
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
  const { storage, enabled, resetForReplay } =
    useStudioTourPersistence("image_reference");
  const { step, setStep, skipTour, completeTour, startTourNow } =
    useStudioTourController<ImageReferenceTourSpotlightStep>({
      storage,
      enabled,
      isBlocked: isGenerating,
    });

  useTourReplayListener("image_reference", resetForReplay, startTourNow);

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
      setStep("top");
      return;
    }

    if (step === "top" && hasTop) {
      setStep("bottom");
      return;
    }

    if (step === "bottom" && hasBottom) {
      setStep("prompt");
    }
  }, [hasBottom, hasModel, hasReference, hasTop, setStep, step]);

  const startSpotlight = useCallback(() => {
    setStep(
      firstIncompleteSpotlightStep({
        hasReference,
        hasTop,
        hasBottom,
        modelStepDone: hasModel,
      }),
    );
  }, [hasBottom, hasModel, hasReference, hasTop, setStep]);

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
      : IMAGE_REFERENCE_TOUR_STEPS[step];

  const garmentSheetOpen =
    garmentSheetKind !== null || garmentUploadSheetKind !== null;
  const spotlightHidden =
    (step === "model" && modelSheetOpen) ||
    ((step === "top" || step === "bottom") && garmentSheetOpen) ||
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
