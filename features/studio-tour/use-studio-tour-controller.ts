"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { STUDIO_TOUR_START_DELAY_MS } from "@/features/studio-tour/constants";

type TourStorage = {
  isCompleted: () => boolean;
  markCompleted: () => void;
};

type UseStudioTourControllerOptions<TStep extends string> = {
  storage: TourStorage;
  startDelayMs?: number;
  isBlocked?: boolean;
  initialStep?: TStep | "idle";
  /** Step to enter after the start delay. Defaults to welcome. */
  startStep?: TStep | "welcome";
};

export function useStudioTourController<TStep extends string>({
  storage,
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

  useEffect(() => {
    if (storage.isCompleted()) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (storage.isCompleted() || isBlockedRef.current) {
        return;
      }

      setStep((current) => (current === "idle" ? startStep : current));
    }, startDelayMs);

    return () => window.clearTimeout(timer);
  }, [startDelayMs, startStep, storage]);

  const completeTour = useCallback(() => {
    storage.markCompleted();
    setStep("completed");
  }, [storage]);

  return {
    step,
    setStep,
    completeTour,
  };
}
