"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { STUDIO_TOUR_EXIT_MS } from "@/features/studio-tour/constants";

export function useTourExit() {
  const [exiting, setExiting] = useState(false);
  const timerRef = useRef<number | null>(null);
  const exitingRef = useRef(false);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const runWithExit = useCallback((next: () => void) => {
    if (exitingRef.current) {
      return;
    }

    exitingRef.current = true;
    setExiting(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      exitingRef.current = false;
      setExiting(false);
      next();
    }, STUDIO_TOUR_EXIT_MS);
  }, []);

  return { exiting, runWithExit };
}
