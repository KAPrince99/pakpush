"use client";

import { memo } from "react";
import { StudioTourCompletionModal } from "@/features/studio-tour/components/studio-tour-completion-modal";
import { StudioTourSpotlight } from "@/features/studio-tour/components/studio-tour-spotlight";
import { StudioTourWelcomeModal } from "@/features/studio-tour/components/studio-tour-welcome-modal";
import type {
  StudioTourCompletionContent,
  StudioTourSpotlightStepConfig,
  StudioTourWelcomeContent,
} from "@/features/studio-tour/types";

type StudioTourProps = {
  phase: "idle" | "welcome" | "spotlight" | "done" | "completed";
  welcome?: StudioTourWelcomeContent | null;
  completion?: StudioTourCompletionContent | null;
  spotlight: StudioTourSpotlightStepConfig | null;
  spotlightHidden?: boolean;
  exiting?: boolean;
  onWelcomeAction?: () => void;
  onCompletionAction?: () => void;
  onSkip: () => void;
  onSpotlightAction?: () => void;
};

export const StudioTour = memo(function StudioTour({
  phase,
  welcome,
  completion,
  spotlight,
  spotlightHidden = false,
  exiting = false,
  onWelcomeAction,
  onCompletionAction,
  onSkip,
  onSpotlightAction,
}: StudioTourProps) {
  if (phase === "idle" || phase === "completed") {
    return null;
  }

  if (phase === "welcome") {
    if (!welcome || !onWelcomeAction) {
      return null;
    }

    return (
      <StudioTourWelcomeModal
        content={welcome}
        exiting={exiting}
        onAction={onWelcomeAction}
        onSkip={onSkip}
      />
    );
  }

  if (phase === "done") {
    if (!completion || !onCompletionAction) {
      return null;
    }

    return (
      <StudioTourCompletionModal
        content={completion}
        exiting={exiting}
        onAction={onCompletionAction}
      />
    );
  }

  if (!spotlight) {
    return null;
  }

  return (
    <StudioTourSpotlight
      targetId={spotlight.targetId}
      content={spotlight}
      preferSide={spotlight.preferSide}
      hidden={spotlightHidden}
      exiting={exiting}
      onAction={onSpotlightAction}
      onSkip={onSkip}
    />
  );
});
