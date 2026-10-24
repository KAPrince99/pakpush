"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ImageReferenceProjectHeading } from "@/features/image-reference/components/image-reference-project-heading";
import {
  IMAGE_REFERENCE_VIEWS,
  IMAGE_REFERENCE_SESSION_NEW_LABEL,
  IMAGE_REFERENCE_SHARE_LABEL,
} from "@/features/image-reference/constants";
import { useImageReferenceMockGenerate } from "@/features/image-reference/hooks/use-image-reference-mock-generate";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { studioIcons } from "@/features/studio/components/studio-icons";
import { useDownloadImage } from "@/hooks/use-download-image";
import { cn } from "@/lib/utils";

export function ImageReferenceStudioToolbar() {
  const view = useImageReferenceStore((state) => state.view);
  const setView = useImageReferenceStore((state) => state.setView);
  const resetSession = useImageReferenceStore((state) => state.resetSession);
  const { isGenerating, outputUrl, status } = useImageReferenceMockGenerate();
  const { download, isDownloading } = useDownloadImage();
  const hasResult = status === "completed" && Boolean(outputUrl);
  const PlusIcon = studioIcons.plus;

  async function shareResult() {
    if (!outputUrl || !hasResult) {
      return;
    }

    const url = new URL(outputUrl, window.location.origin).toString();

    if (!navigator.share) {
      return;
    }

    try {
      await navigator.share({
        title: IMAGE_REFERENCE_SHARE_LABEL,
        url,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
    }
  }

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
                disabled={isGenerating}
                onClick={() => setView(item.id)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                  isActive
                    ? "border-accent bg-surface shadow-sm"
                    : "border-transparent bg-transparent hover:border-border hover:bg-surface",
                  isGenerating
                    ? "cursor-not-allowed opacity-50"
                    : "cursor-pointer",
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
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="primary"
            className="gap-2"
            disabled={isGenerating}
            onClick={resetSession}
          >
            <PlusIcon />
            {IMAGE_REFERENCE_SESSION_NEW_LABEL}
          </Button>
          <Button
            type="button"
            disabled={!hasResult}
            className={
              hasResult
                ? "bg-emerald-600 text-white hover:bg-emerald-700 hover:opacity-100"
                : "bg-hover text-muted"
            }
            onClick={shareResult}
          >
            {IMAGE_REFERENCE_SHARE_LABEL}
          </Button>
          <Button
            type="button"
            variant="ghost"
            aria-label="Download generated image"
            disabled={!hasResult || isDownloading}
            className={cn(
              "h-10 w-10 px-0",
              hasResult ? "text-foreground" : "text-muted",
            )}
            onClick={() => {
              if (!outputUrl) {
                return;
              }

              download(outputUrl, "pakstudios-image-reference-mock.jpeg");
            }}
          >
            <Download aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
          </Button>
        </div>
      </div>
    </div>
  );
}
