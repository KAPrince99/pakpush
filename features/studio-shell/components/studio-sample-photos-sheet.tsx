"use client";

import { useEffect, useState } from "react";
import { Upload } from "lucide-react";
import { AppImage } from "@/components/ui/app-image";
import { Button } from "@/components/ui/button";
import type { StudioSamplePhoto } from "@/features/studio-shell/sample-photos";
import { cn } from "@/lib/utils";

type SheetTab = "presets" | "device";

type StudioSamplePhotosSheetProps = {
  open: boolean;
  samples: readonly StudioSamplePhoto[];
  disabled?: boolean;
  remainingSlots: number;
  title?: string;
  description?: string;
  onClose: () => void;
  onPickSample: (sample: StudioSamplePhoto) => Promise<void> | void;
  onPickDevice: () => void;
};

export function StudioSamplePhotosSheet({
  open,
  samples,
  disabled = false,
  remainingSlots,
  title = "Add product photos",
  description = "Try a preset photo or upload from your device.",
  onClose,
  onPickSample,
  onPickDevice,
}: StudioSamplePhotosSheetProps) {
  const [tab, setTab] = useState<SheetTab>("presets");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canPick = !disabled && remainingSlots > 0 && pendingId === null;

  useEffect(() => {
    if (!open) {
      setPendingId(null);
      setError(null);
      return;
    }

    setTab("presets");
    setPendingId(null);
    setError(null);

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  if (!open) {
    return null;
  }

  async function handleSample(sample: StudioSamplePhoto) {
    if (!canPick) {
      return;
    }

    setError(null);
    setPendingId(sample.id);

    try {
      await onPickSample(sample);
      onClose();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to load the sample photo.",
      );
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 p-3 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title || "Add photos"}
        className="flex h-[min(85vh,42rem)] max-h-[calc(100vh-1.5rem)] w-full max-w-6xl flex-col overflow-hidden border border-border bg-background shadow-lg sm:max-h-[calc(100vh-2rem)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 border-b border-border px-5 py-3 sm:px-6">
          <div className="min-w-0">
            {title ? (
              <h2 className="truncate text-lg font-semibold text-foreground">
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="mt-0.5 truncate text-sm text-muted">{description}</p>
            ) : null}
          </div>

          <div
            role="tablist"
            aria-label="Photo source"
            className="relative flex w-[min(100vw-8rem,24rem)] border border-foreground/25 p-1"
          >
            <span
              aria-hidden
              className={cn(
                "pointer-events-none absolute inset-y-1 left-1 z-0 w-[calc((100%_-_0.5rem)/2)] border border-foreground/35 bg-foreground/10 transition-transform duration-300 ease-out motion-reduce:transition-none",
                tab === "device" && "translate-x-full",
              )}
            />
            <button
              type="button"
              role="tab"
              aria-selected={tab === "presets"}
              onClick={() => setTab("presets")}
              className={cn(
                "relative z-10 min-w-0 flex-1 cursor-pointer px-3 py-2 text-center text-sm font-medium transition-colors duration-200",
                tab === "presets"
                  ? "font-semibold text-foreground"
                  : "text-foreground/70 hover:text-foreground",
              )}
            >
              Try a preset
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "device"}
              onClick={() => setTab("device")}
              className={cn(
                "relative z-10 min-w-0 flex-1 cursor-pointer px-3 py-2 text-center text-sm font-medium transition-colors duration-200",
                tab === "device"
                  ? "font-semibold text-foreground"
                  : "text-foreground/70 hover:text-foreground",
              )}
            >
              Upload from device
            </button>
          </div>

          <div className="flex justify-end">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-5 sm:p-6">
          <div className="flex h-full min-h-[28rem] flex-col">
            {tab === "presets" ? (
              <div className="mx-auto grid w-full max-w-4xl grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 md:gap-3">
                {samples.map((sample) => {
                  const isPending = pendingId === sample.id;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      disabled={!canPick}
                      onClick={() => {
                        void handleSample(sample);
                      }}
                      className={cn(
                        "group relative aspect-[3/4] overflow-hidden border border-border bg-white text-left transition hover:border-link disabled:cursor-not-allowed disabled:opacity-50",
                        isPending && "border-link",
                      )}
                    >
                      <AppImage
                        src={sample.src}
                        alt={sample.alt}
                        fill
                        sizes="(max-width: 640px) 40vw, (max-width: 768px) 28vw, 180px"
                        className="object-contain p-2 transition group-hover:scale-[1.02]"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-black/55 px-2 py-1.5 text-xs font-medium text-white">
                        {sample.label}
                      </span>
                      {isPending ? (
                        <span className="absolute inset-0 flex items-center justify-center bg-black/35">
                          <span
                            aria-hidden="true"
                            className="size-6 animate-spin rounded-full border-2 border-white/40 border-t-white"
                          />
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex h-full flex-1 flex-col items-center justify-center border border-dashed border-border bg-elevated/40 px-6 py-12 text-center">
                <Upload
                  aria-hidden="true"
                  className="mb-4 size-8 text-muted"
                  strokeWidth={1.75}
                />
                <p className="text-base font-medium text-foreground">
                  Upload from your device
                </p>
                <p className="mt-2 max-w-md text-sm text-muted">
                  JPG, PNG, or WebP. You can add up to {remainingSlots} more
                  photo{remainingSlots === 1 ? "" : "s"}.
                </p>
                <Button
                  type="button"
                  className="mt-6"
                  disabled={!canPick}
                  onClick={onPickDevice}
                >
                  Choose files
                </Button>
              </div>
            )}

            {error ? (
              <p className="mt-4 text-sm text-red-600 dark:text-red-400">
                {error}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
