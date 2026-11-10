"use client";

import { memo } from "react";
import { X } from "lucide-react";
import { AppImage } from "@/components/ui/app-image";
import { Button } from "@/components/ui/button";
import type { StudioTourWelcomeContent } from "@/features/studio-tour/types";
import { cn } from "@/lib/utils";

type StudioTourWelcomeModalProps = {
  content: StudioTourWelcomeContent;
  exiting?: boolean;
  onAction: () => void;
  onSkip: () => void;
};

export const StudioTourWelcomeModal = memo(function StudioTourWelcomeModal({
  content,
  exiting = false,
  onAction,
  onSkip,
}: StudioTourWelcomeModalProps) {
  const {
    title,
    tagline,
    body,
    imageSrc,
    imageAlt,
    capabilitiesTitle,
    capabilities,
    actionLabel,
  } = content;

  return (
    <div
      className={cn(
        "fixed inset-0 z-[70] flex items-end justify-center bg-black/55 p-3 sm:items-center sm:p-6",
        exiting ? "studio-tour-backdrop-out" : "studio-tour-backdrop-in",
      )}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="studio-tour-welcome-title"
        className={cn(
          "relative grid w-full max-w-4xl overflow-hidden rounded-2xl border border-border bg-background shadow-2xl md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]",
          exiting ? "studio-tour-panel-out" : "studio-tour-panel-in",
        )}
      >
        <button
          type="button"
          aria-label="Close tour"
          disabled={exiting}
          onClick={onSkip}
          className="absolute top-3 right-3 z-10 inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm transition hover:bg-hover disabled:pointer-events-none md:bg-transparent md:shadow-none"
        >
          <X aria-hidden="true" className="size-4" strokeWidth={2} />
        </button>

        <div className="relative min-h-44 bg-elevated sm:min-h-56 md:min-h-[28rem]">
          <AppImage
            src={imageSrc}
            alt={imageAlt}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />
        </div>

        <div className="flex flex-col justify-between gap-6 p-5 sm:p-7 md:p-8">
          <div className="space-y-4 pr-8">
            <h2
              id="studio-tour-welcome-title"
              className="font-display text-2xl font-bold tracking-tight text-foreground uppercase sm:text-3xl"
            >
              {title}
            </h2>
            <p className="text-sm font-medium leading-6 text-foreground sm:text-base">
              {tagline}
            </p>
            <p className="text-sm leading-6 text-muted">{body}</p>

            <div className="space-y-2 pt-1">
              <p className="text-xs font-semibold tracking-wide text-foreground uppercase">
                {capabilitiesTitle}
              </p>
              <ul className="space-y-2">
                {capabilities.map((item) => (
                  <li
                    key={item}
                    className="flex gap-2 text-sm leading-5 text-muted"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2 size-1.5 shrink-0 rounded-full bg-link"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <Button
            type="button"
            size="lg"
            disabled={exiting}
            onClick={onAction}
            className="h-12 w-full rounded-xl bg-link text-white hover:bg-link-hover hover:opacity-100"
          >
            {actionLabel}
          </Button>
        </div>
      </div>
    </div>
  );
});
