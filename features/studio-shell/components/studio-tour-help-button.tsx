"use client";

import { useTourReplayStore } from "@/features/studio-tour/tour-replay-store";
import type { StudioOnboardingKey } from "@/types/studio-onboarding";

type StudioTourHelpButtonProps = {
  studioKey: StudioOnboardingKey;
  disabled?: boolean;
  className?: string;
};

export function StudioTourHelpButton({
  studioKey,
  disabled = false,
  className,
}: StudioTourHelpButtonProps) {
  const requestReplay = useTourReplayStore((state) => state.requestReplay);

  return (
    <button
      type="button"
      disabled={disabled}
      className={
        className ??
        "text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:pointer-events-none disabled:opacity-50"
      }
      onClick={() => requestReplay(studioKey)}
    >
      Learn how this studio works
    </button>
  );
}
