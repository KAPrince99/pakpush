"use client";

import { useLayoutEffect, useState } from "react";
import {
  readTargetRect,
  type TargetRect,
} from "@/features/studio-tour/positioning";

const MAX_TARGET_RETRIES = 60;

export function useTargetRect(targetId: string, enabled: boolean) {
  const [rect, setRect] = useState<TargetRect | null>(null);

  useLayoutEffect(() => {
    if (!enabled) {
      setRect(null);
      return;
    }

    let cancelled = false;
    let frame = 0;
    let tries = 0;
    let scrolled = false;

    function measure() {
      const next = readTargetRect(targetId);
      if (!cancelled) {
        setRect(next);
      }

      if (next) {
        if (!scrolled) {
          scrolled = true;
          document
            .getElementById(targetId)
            ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
        return;
      }

      if (tries >= MAX_TARGET_RETRIES) {
        return;
      }

      tries += 1;
      frame = window.requestAnimationFrame(measure);
    }

    measure();

    const scroller = document
      .getElementById(targetId)
      ?.closest("[data-studio-editor-scroll]");

    function onResize() {
      const next = readTargetRect(targetId);
      if (!cancelled) {
        setRect(next);
      }
    }

    window.addEventListener("resize", onResize);
    scroller?.addEventListener("scroll", onResize, { passive: true });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      scroller?.removeEventListener("scroll", onResize);
    };
  }, [enabled, targetId]);

  return rect;
}
