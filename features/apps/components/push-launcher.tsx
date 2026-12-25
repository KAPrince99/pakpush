"use client";

import { PakpushMark } from "@/components/brand/pakpush-mark";
import { cn } from "@/lib/utils";

export function PushLauncher({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={open ? "Close Push" : "Open Push"}
      aria-expanded={open}
      onClick={onToggle}
      className="group absolute right-4 bottom-4 z-30 flex items-center gap-2"
    >
      <span className="pointer-events-none border border-border bg-surface px-2 py-1 text-xs font-medium text-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        Push
      </span>
      <span
        className={cn(
          "push-avatar relative flex size-14 items-center justify-center border bg-surface",
          open ? "border-accent" : "border-border",
        )}
      >
        <span aria-hidden className="push-avatar-ring absolute inset-0" />
        <PakpushMark className="relative size-7" />
      </span>
    </button>
  );
}
