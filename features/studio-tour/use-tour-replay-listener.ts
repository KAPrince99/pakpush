"use client";

import { useEffect, useRef } from "react";
import { useTourReplayStore } from "@/features/studio-tour/tour-replay-store";
import type { StudioOnboardingKey } from "@/types/studio-onboarding";

export function useTourReplayListener(
  studioKey: StudioOnboardingKey,
  resetForReplay: () => Promise<unknown>,
  startTourNow: () => void,
) {
  const token = useTourReplayStore((state) => state.tokens[studioKey] ?? 0);
  const seenTokenRef = useRef(0);

  useEffect(() => {
    if (token === 0 || token === seenTokenRef.current) {
      return;
    }

    seenTokenRef.current = token;
    let cancelled = false;

    void (async () => {
      await resetForReplay();
      if (!cancelled) {
        startTourNow();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [resetForReplay, startTourNow, token]);
}
