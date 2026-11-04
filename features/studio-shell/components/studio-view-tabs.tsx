"use client";

import { memo } from "react";
import { NewProjectButton } from "@/components/new-project-button";
import { STUDIO_VIEWS, type StudioView } from "@/features/studio-shell/constants";
import { cn } from "@/lib/utils";

export const StudioViewTabs = memo(function StudioViewTabs({
  view,
  isGenerating,
  onViewChange,
}: {
  view: StudioView;
  isGenerating: boolean;
  onViewChange: (view: StudioView) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Studio views"
      className="flex items-center gap-3"
    >
      {STUDIO_VIEWS.map((item, index) => {
        const isActive = view === item.id;

        return (
          <div key={item.id} className="inline-grid">
            <NewProjectButton
              aria-hidden
              tabIndex={-1}
              className="pointer-events-none invisible col-start-1 row-start-1"
            />
            <button
              type="button"
              role="tab"
              aria-selected={isActive}
              disabled={isGenerating}
              onClick={() => onViewChange(item.id)}
              className={cn(
                "col-start-1 row-start-1 flex h-10 w-full min-w-0 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors",
                isActive
                  ? "border-accent bg-surface shadow-sm"
                  : "border-transparent bg-transparent hover:border-border hover:bg-surface",
                isGenerating ? "cursor-not-allowed" : "cursor-pointer",
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "bg-hover text-muted",
                )}
              >
                {index + 1}
              </span>
              <span>{item.label}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
});
