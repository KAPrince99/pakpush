"use client";

import { memo, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { AppImage } from "@/components/ui/app-image";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PreviewStatus = "loading" | "loaded" | "error";

function CarouselSlideImage({
  url,
  alt,
  status,
  setStatus,
}: {
  url: string;
  alt: string;
  status: PreviewStatus;
  setStatus: (url: string, status: PreviewStatus) => void;
}) {
  useEffect(() => {
    const probe = new window.Image();
    const onLoad = () => setStatus(url, "loaded");
    const onError = () => setStatus(url, "error");
    probe.addEventListener("load", onLoad);
    probe.addEventListener("error", onError);
    probe.src = url;
    if (probe.complete && probe.naturalWidth > 0) {
      onLoad();
    }
    return () => {
      probe.removeEventListener("load", onLoad);
      probe.removeEventListener("error", onError);
    };
  }, [url, setStatus]);

  return (
    <AppImage
      src={url}
      alt={alt}
      fill
      sizes="(min-width: 640px) 40vw, 90vw"
      className={cn(
        "object-contain",
        status === "loaded" ? "opacity-100" : "opacity-0",
      )}
      onError={() => setStatus(url, "error")}
      onLoad={() => setStatus(url, "loaded")}
    />
  );
}

function pruneStatuses(
  current: Record<string, PreviewStatus>,
  urls: string[],
): Record<string, PreviewStatus> {
  const next: Record<string, PreviewStatus> = {};

  for (const url of urls) {
    const status = current[url];

    if (status) {
      next[url] = status;
    }
  }

  return Object.keys(next).length === Object.keys(current).length
    ? current
    : next;
}

function slideAlt(count: number, index: number) {
  if (count === 1) {
    return "Generated image to post";
  }

  return index === 0 ? "Front photo to post" : "Back photo to post";
}

export const BufferPostPreview = memo(function BufferPostPreview({
  imageUrls,
  onRemoveImage,
  onAddImage,
  canAddImage = false,
}: {
  imageUrls: string[];
  onRemoveImage?: (index: number) => void;
  onAddImage?: () => void;
  canAddImage?: boolean;
}) {
  const count = imageUrls.length;
  const [index, setIndex] = useState(0);
  const [statuses, setStatuses] = useState<Record<string, PreviewStatus>>({});
  const [previousCount, setPreviousCount] = useState(count);
  const [previousUrls, setPreviousUrls] = useState(imageUrls);
  const safeIndex = count === 0 ? 0 : Math.min(index, count - 1);
  const activeUrl = imageUrls[safeIndex] ?? "";
  const activeStatus = activeUrl ? (statuses[activeUrl] ?? "loading") : "error";
  const multiple = count > 1;
  const empty = count === 0;
  const showActions =
    (canAddImage && Boolean(onAddImage)) || (!empty && Boolean(onRemoveImage));

  // Adjust state while rendering when the props change (no effect needed):
  // jump to a newly added photo, otherwise keep the index within range.
  if (count !== previousCount) {
    setPreviousCount(count);
    setIndex(
      count > previousCount
        ? count - 1
        : Math.min(index, Math.max(count - 1, 0)),
    );
  }

  // Drop load/error state for photos that are no longer in the list.
  if (imageUrls !== previousUrls) {
    setPreviousUrls(imageUrls);
    setStatuses((current) => pruneStatuses(current, imageUrls));
  }

  function show(next: number) {
    if (count === 0) {
      return;
    }

    setIndex((next + count) % count);
  }

  function setStatus(url: string, status: PreviewStatus) {
    setStatuses((current) => {
      if (current[url] === status) {
        return current;
      }

      return { ...current, [url]: status };
    });
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {multiple ? (
        <p className="shrink-0 text-sm font-medium text-foreground">
          {count} images
        </p>
      ) : null}
      <div className="relative min-h-0 flex-1 overflow-hidden border border-border bg-surface">
        {empty ? (
          <div className="flex h-full min-h-40 items-center justify-center p-3">
            <p className="text-sm text-muted">No image selected</p>
          </div>
        ) : (
          <>
            {activeStatus === "loading" ? (
              <div
                className="absolute inset-0 z-10 animate-pulse bg-hover"
                role="status"
                aria-label="Loading image"
              />
            ) : null}
            {activeStatus === "error" ? (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-surface p-3">
                <p className="text-sm text-muted" role="alert">
                  Image failed to load
                </p>
              </div>
            ) : null}
            <div
              className="flex h-full transition-transform duration-300 ease-out"
              style={{ transform: `translateX(-${safeIndex * 100}%)` }}
            >
              {imageUrls.map((url, slideIndex) => {
                const status = statuses[url] ?? "loading";

                return (
                  <div
                    key={url}
                    className="h-full w-full min-w-full shrink-0 p-3"
                  >
                    <div className="relative h-full w-full">
                      <CarouselSlideImage
                        url={url}
                        alt={slideAlt(count, slideIndex)}
                        status={status}
                        setStatus={setStatus}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            {multiple ? (
              <>
                <button
                  type="button"
                  className="absolute left-1 top-1/2 z-20 -translate-y-1/2 p-1 text-black transition-opacity hover:text-black/70"
                  aria-label="Show the previous photo"
                  onClick={() => show(safeIndex - 1)}
                >
                  <ChevronLeft className="h-8 w-8" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  className="absolute right-1 top-1/2 z-20 -translate-y-1/2 p-1 text-black transition-opacity hover:text-black/70"
                  aria-label="Show the next photo"
                  onClick={() => show(safeIndex + 1)}
                >
                  <ChevronRight className="h-8 w-8" strokeWidth={1.75} />
                </button>
                <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center gap-1.5">
                  {imageUrls.map((url, slideIndex) => (
                    <span
                      key={url}
                      className={cn(
                        "h-1.5 w-1.5 rounded-full drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]",
                        slideIndex === safeIndex
                          ? "bg-white"
                          : "bg-white/45",
                      )}
                      aria-hidden
                    />
                  ))}
                </div>
              </>
            ) : null}
          </>
        )}
      </div>
      {showActions ? (
        <div className="flex shrink-0 items-center justify-between gap-3">
          {canAddImage && onAddImage ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="gap-1.5 rounded-none bg-hover hover:bg-border"
              onClick={onAddImage}
            >
              <Plus className="h-4 w-4" />
              {empty ? "Choose image" : "Add image"}
            </Button>
          ) : (
            <span />
          )}
          {!empty && onRemoveImage ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="gap-1.5 rounded-none bg-hover hover:bg-border"
              onClick={() => onRemoveImage(safeIndex)}
            >
              <Trash2 className="h-4 w-4" />
              Remove image
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
});
