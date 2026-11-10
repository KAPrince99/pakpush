"use client";

import { useCallback } from "react";
import { StudioTour } from "@/features/studio-tour/components/studio-tour";
import { useBufferPostTour } from "@/features/studio-tour/buffer-post/use-buffer-post-tour";
import { useTourExit } from "@/features/studio-tour/use-tour-exit";

export function BufferPostTour({
  spotlightHidden = false,
}: {
  spotlightHidden?: boolean;
}) {
  const {
    phase,
    completion,
    spotlight,
    spotlightAction,
    completionAction,
    skipTour,
  } = useBufferPostTour(spotlightHidden);
  const { exiting, runWithExit } = useTourExit();

  const onSkip = useCallback(() => {
    runWithExit(skipTour);
  }, [runWithExit, skipTour]);

  const onSpotlightAction = useCallback(() => {
    if (!spotlightAction) {
      return;
    }

    const isLast = spotlight?.targetId === "buffer-post-editor-actions";
    if (isLast) {
      runWithExit(spotlightAction);
      return;
    }

    spotlightAction();
  }, [runWithExit, spotlight?.targetId, spotlightAction]);

  const onCompletionAction = useCallback(() => {
    if (!completionAction) {
      return;
    }

    runWithExit(completionAction);
  }, [completionAction, runWithExit]);

  return (
    <StudioTour
      phase={phase}
      completion={completion}
      spotlight={spotlight}
      spotlightHidden={spotlightHidden}
      exiting={exiting}
      onSkip={onSkip}
      onSpotlightAction={spotlightAction ? onSpotlightAction : undefined}
      onCompletionAction={completionAction ? onCompletionAction : undefined}
    />
  );
}
