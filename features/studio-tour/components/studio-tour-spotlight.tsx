"use client";

import { memo } from "react";
import { Button } from "@/components/ui/button";
import { getTipPosition } from "@/features/studio-tour/positioning";
import type { StudioTourSpotlightContent } from "@/features/studio-tour/types";
import { useTargetRect } from "@/features/studio-tour/use-target-rect";
import { cn } from "@/lib/utils";

type StudioTourSpotlightProps = {
  targetId: string;
  content: StudioTourSpotlightContent;
  onSkip: () => void;
  onAction?: () => void;
  hidden?: boolean;
  preferSide?: boolean;
  exiting?: boolean;
};

export const StudioTourSpotlight = memo(function StudioTourSpotlight({
  targetId,
  content,
  onSkip,
  onAction,
  hidden = false,
  preferSide = false,
  exiting = false,
}: StudioTourSpotlightProps) {
  const rect = useTargetRect(targetId, !hidden);
  if (!rect) {
    return null;
  }

  const tipPosition = getTipPosition(rect, preferSide);
  const isFaded = hidden || exiting;
  const { title, body, actionLabel } = content;

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-0 z-[70] transition-opacity duration-200 ease-out",
        isFaded ? "opacity-0" : "opacity-100",
        !hidden && !exiting && "studio-tour-backdrop-in",
        exiting && "studio-tour-backdrop-out",
      )}
    >
      <div
        aria-hidden="true"
        className="absolute rounded-xl ring-2 ring-primary transition-[top,left,width,height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.4)",
        }}
      />
      <div
        key={targetId}
        role="dialog"
        aria-modal="false"
        aria-labelledby="studio-tour-spotlight-title"
        className={cn(
          "pointer-events-auto absolute w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-border bg-background p-4 shadow-lg transition-[top,left] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          exiting ? "studio-tour-tip-out" : "studio-tour-tip-in",
          (hidden || exiting) && "pointer-events-none",
        )}
        style={{ top: tipPosition.top, left: tipPosition.left }}
      >
        <h2
          id="studio-tour-spotlight-title"
          className="text-base font-semibold text-foreground"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
        <div className="mt-4 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={exiting || hidden}
            onClick={onSkip}
          >
            Skip tour
          </Button>
          {actionLabel && onAction ? (
            <Button
              type="button"
              size="sm"
              disabled={exiting || hidden}
              onClick={onAction}
            >
              {actionLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
});
