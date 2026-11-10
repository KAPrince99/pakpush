"use client";

import { useEffect } from "react";
import { STUDIO_TOUR_POST_TARGET_ID } from "@/features/studio-tour/constants";
import { armStudioTourPostHandoff } from "@/features/studio-tour/post-handoff";

/** Fade out the Post spotlight, then let Buffer UI open after the exit. */
export function useCompleteTourOnPostClick(input: {
  enabled: boolean;
  onComplete: () => void;
}) {
  const { enabled, onComplete } = input;

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const target = document.getElementById(STUDIO_TOUR_POST_TARGET_ID);
    if (!target) {
      return;
    }

    function handleActivate() {
      armStudioTourPostHandoff();
      onComplete();
    }

    target.addEventListener("pointerdown", handleActivate);
    return () => target.removeEventListener("pointerdown", handleActivate);
  }, [enabled, onComplete]);
}
