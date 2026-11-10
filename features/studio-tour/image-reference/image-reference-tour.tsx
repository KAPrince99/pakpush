"use client";

import { useCallback } from "react";
import { StudioTour } from "@/features/studio-tour/components/studio-tour";
import { IMAGE_REFERENCE_TOUR_WELCOME } from "@/features/studio-tour/image-reference/constants";
import { useImageReferenceTour } from "@/features/studio-tour/image-reference/use-image-reference-tour";
import { useCompleteTourOnPostClick } from "@/features/studio-tour/use-complete-tour-on-post-click";
import { useTourExit } from "@/features/studio-tour/use-tour-exit";

export function ImageReferenceTour() {
  const {
    phase,
    spotlight,
    spotlightHidden,
    spotlightAction,
    spotlightExitAction,
    startSpotlight,
    skipTour,
  } = useImageReferenceTour();
  const { exiting, runWithExit } = useTourExit();

  const onWelcomeAction = useCallback(() => {
    runWithExit(startSpotlight);
  }, [runWithExit, startSpotlight]);

  const onSkip = useCallback(() => {
    runWithExit(skipTour);
  }, [runWithExit, skipTour]);

  const onSpotlightAction = useCallback(() => {
    if (spotlightExitAction) {
      runWithExit(spotlightExitAction);
      return;
    }

    spotlightAction?.();
  }, [runWithExit, spotlightAction, spotlightExitAction]);

  const onPostButtonComplete = useCallback(() => {
    if (!spotlightExitAction) {
      return;
    }

    runWithExit(spotlightExitAction);
  }, [runWithExit, spotlightExitAction]);

  useCompleteTourOnPostClick({
    enabled: Boolean(spotlightExitAction),
    onComplete: onPostButtonComplete,
  });

  return (
    <StudioTour
      phase={phase}
      welcome={IMAGE_REFERENCE_TOUR_WELCOME}
      spotlight={spotlight}
      spotlightHidden={spotlightHidden}
      exiting={exiting}
      onWelcomeAction={onWelcomeAction}
      onSkip={onSkip}
      onSpotlightAction={
        spotlightAction || spotlightExitAction ? onSpotlightAction : undefined
      }
    />
  );
}
