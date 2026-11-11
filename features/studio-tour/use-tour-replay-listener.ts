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
  const resetRef = useRef(resetForReplay);
  const startRef = useRef(startTourNow);
  resetRef.current = resetForReplay;
  startRef.current = startTourNow;

  useEffect(() => {
    if (token === 0 || token === seenTokenRef.current) {
      return;
    }

    seenTokenRef.current = token;
    let cancelled = false;

    void (async () => {
      await resetRef.current();
      // Only abort if the component unmounts — not when mutation callbacks
      // change identity after the reset writes query cache.
      if (!cancelled) {
        startRef.current();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);
}
