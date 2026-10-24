"use client";

import { Button } from "@/components/ui/button";
import { ImageReferenceProjectHeading } from "@/features/image-reference/components/image-reference-project-heading";
import {
  IMAGE_REFERENCE_VIEWS,
  IMAGE_REFERENCE_SESSION_NEW_LABEL,
} from "@/features/image-reference/constants";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { studioIcons } from "@/features/studio/components/studio-icons";
import { cn } from "@/lib/utils";

export function ImageReferenceStudioToolbar() {
  const view = useImageReferenceStore((state) => state.view);
  const setView = useImageReferenceStore((state) => state.setView);
  const resetSession = useImageReferenceStore((state) => state.resetSession);
  const PlusIcon = studioIcons.plus;

  return (
    <div className="shrink-0 border-b border-border bg-background/80 px-4 py-4 sm:px-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <ImageReferenceProjectHeading />
        <div
          role="tablist"
          aria-label="Image Reference views"
          className="flex items-center gap-3"
        >
          {IMAGE_REFERENCE_VIEWS.map((item, index) => {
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
                  <span className="block text-sm font-medium">
                    {item.label}
                  </span>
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
            variant="primary"
            className="gap-2"
            onClick={resetSession}
          >
            <PlusIcon />
            {IMAGE_REFERENCE_SESSION_NEW_LABEL}
          </Button>
        </div>
      </div>
    </div>
  );
}
