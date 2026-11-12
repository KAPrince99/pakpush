"use client";

import { memo, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AppImage } from "@/components/ui/app-image";
import { cn } from "@/lib/utils";

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export const PreviewMedia = memo(function PreviewMedia({
  imageUrls,
  alt,
  className,
  imageClassName,
  aspectClassName = "aspect-square",
  fit = "cover",
}: {
  imageUrls: string[];
  alt: string;
  className?: string;
  imageClassName?: string;
  aspectClassName?: string;
  /** cover crops to the frame; contain shows the full image. */
  fit?: "cover" | "contain";
}) {
  const [index, setIndex] = useState(0);
  const count = imageUrls.length;
  const safeIndex = count === 0 ? 0 : Math.min(index, count - 1);
  const url = imageUrls[safeIndex];
  const multiple = count > 1;
  const showFull = fit === "contain";

  useEffect(() => {
    setIndex(0);
  }, [imageUrls]);

  if (!url) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-zinc-100 text-sm text-zinc-500",
          showFull ? "min-h-40" : aspectClassName,
          className,
        )}
      >
        No image
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden",
        showFull ? "bg-black" : "bg-zinc-100",
        showFull ? null : aspectClassName,
        className,
      )}
    >
      {showFull ? (
        <AppImage
          src={url}
          alt={alt}
          width={1200}
          height={1500}
          sizes="(min-width: 640px) 30vw, 90vw"
          className={cn("h-auto w-full object-contain", imageClassName)}
        />
      ) : (
        <AppImage
          src={url}
          alt={alt}
          fill
          sizes="(min-width: 640px) 30vw, 90vw"
          className={cn("object-cover", imageClassName)}
        />
      )}
      {multiple ? (
        <>
          <button
            type="button"
            className="absolute left-1 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/40 p-1 text-white"
            aria-label="Show the previous photo"
            onClick={() => setIndex((safeIndex - 1 + count) % count)}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            className="absolute right-1 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/40 p-1 text-white"
            aria-label="Show the next photo"
            onClick={() => setIndex((safeIndex + 1) % count)}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="pointer-events-none absolute inset-x-0 bottom-2 z-10 flex justify-center gap-1">
            {imageUrls.map((item, slideIndex) => (
              <span
                key={`${item}-${slideIndex}`}
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  slideIndex === safeIndex ? "bg-white" : "bg-white/45",
                )}
                aria-hidden
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
});

export const PreviewAvatar = memo(function PreviewAvatar({
  name,
  avatarUrl,
  sizeClassName = "size-8",
}: {
  name: string;
  avatarUrl?: string | null;
  sizeClassName?: string;
}) {
  if (avatarUrl) {
    return (
      <span
        className={cn(
          "relative inline-block shrink-0 overflow-hidden rounded-full",
          sizeClassName,
        )}
      >
        <AppImage
          src={avatarUrl}
          alt=""
          fill
          sizes="48px"
          className="object-cover"
        />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-zinc-200 text-[0.65rem] font-semibold text-zinc-700",
        sizeClassName,
      )}
      aria-hidden
    >
      {initialsFromName(name)}
    </span>
  );
});

export const PreviewCaption = memo(function PreviewCaption({
  text,
  emptyLabel = "No caption yet",
  className,
  clampLines,
}: {
  text: string;
  emptyLabel?: string;
  className?: string;
  clampLines?: number;
}) {
  const trimmed = text.trim();

  if (!trimmed) {
    return (
      <p className={cn("text-sm italic text-zinc-400", className)}>{emptyLabel}</p>
    );
  }

  return (
    <p
      className={cn(
        "whitespace-pre-wrap text-sm leading-snug text-zinc-900",
        clampLines === 3 ? "line-clamp-3" : null,
        className,
      )}
    >
      {trimmed}
    </p>
  );
});

export function firstCaptionLine(caption: string, max = 80, fallback = "Untitled") {
  const line = caption.trim().split(/\n/)[0] ?? "";
  return line.slice(0, max) || fallback;
}
