"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { STUDIO_TOUR_START_DELAY_MS } from "@/features/studio-tour/constants";
import type { TourStorage } from "@/features/studio-tour/storage";

type UseStudioTourControllerOptions<TStep extends string> = {
  storage: TourStorage;
  /** When false, the tour never auto-starts (loading, signed out, or dismissed gate). */
  enabled?: boolean;
  startDelayMs?: number;
  isBlocked?: boolean;
  initialStep?: TStep | "idle";
  /** Step to enter after the start delay. Defaults to welcome. */
  startStep?: TStep | "welcome";
};

export function useStudioTourController<TStep extends string>({
  storage,
  enabled = true,
  startDelayMs = STUDIO_TOUR_START_DELAY_MS,
  isBlocked = false,
  initialStep = "idle",
  startStep = "welcome",
}: UseStudioTourControllerOptions<TStep>) {
  const [step, setStep] = useState<
    TStep | "idle" | "welcome" | "done" | "completed"
  >(initialStep);
  const isBlockedRef = useRef(isBlocked);
  isBlockedRef.current = isBlocked;
  const storageRef = useRef(storage);
  storageRef.current = storage;

  useEffect(() => {
    if (!enabled) {
      return;
    }

    if (storageRef.current.isDismissed()) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (!enabled || storageRef.current.isDismissed() || isBlockedRef.current) {
        return;
      }

      setStep((current) => (current === "idle" ? startStep : current));
    }, startDelayMs);

    return () => window.clearTimeout(timer);
  }, [enabled, startDelayMs, startStep]);

  const skipTour = useCallback(() => {
    storageRef.current.dismiss("skipped");
    setStep("completed");
  }, []);

  const completeTour = useCallback(() => {
    storageRef.current.dismiss("completed");
    setStep("completed");
  }, []);

  const startTourNow = useCallback(() => {
    setStep(startStep);
  }, [startStep]);

  return {
    step,
    setStep,
    skipTour,
    completeTour,
    startTourNow,
  };
}
