"use client";

import { Button } from "@/components/ui/button";
import {
  OUTFIT_REFERENCE_VIEWS,
  OUTFIT_SESSION_NEW_LABEL,
  OUTFIT_SESSION_TITLE,
} from "@/features/outfit-reference/constants";
import { useOutfitReferenceStore } from "@/features/outfit-reference/store/outfit-reference-store";
import { cn } from "@/lib/utils";

export function OutfitStudioToolbar() {
  const view = useOutfitReferenceStore((state) => state.view);
  const setView = useOutfitReferenceStore((state) => state.setView);
  const resetSession = useOutfitReferenceStore((state) => state.resetSession);

  return (
    <div className="shrink-0 border-b border-border bg-background/80 px-4 py-4 sm:px-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <p className="truncate text-sm font-medium text-foreground">
          {OUTFIT_SESSION_TITLE}
        </p>
        <div
          role="tablist"
          aria-label="Outfit views"
          className="flex items-center gap-3"
        >
          {OUTFIT_REFERENCE_VIEWS.map((item, index) => {
            const isActive = view === item.id;

            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setView(item.id)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                  isActive
                    ? "border-accent bg-surface shadow-sm"
                    : "border-transparent bg-transparent hover:border-border hover:bg-surface",
                )}
              >
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-hover text-muted",
                  )}
                >
                  {index + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{item.label}</span>
                  <span className="hidden truncate text-xs text-muted xl:block">
                    {item.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex justify-end">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={resetSession}
          >
            {OUTFIT_SESSION_NEW_LABEL}
          </Button>
        </div>
      </div>
    </div>
  );
}
