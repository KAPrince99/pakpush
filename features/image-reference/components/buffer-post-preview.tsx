"use client";

import { memo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const BufferPostPreview = memo(function BufferPostPreview({
  imageUrls,
}: {
  imageUrls: string[];
}) {
  const [index, setIndex] = useState(0);
  const count = imageUrls.length;
  const safeIndex = count === 0 ? 0 : index % count;
  const imageUrl = imageUrls[safeIndex] ?? "";
  const multiple = count > 1;
  const alt =
    count === 1
      ? "Generated image to post"
      : safeIndex === 0
        ? "Front photo to post"
        : "Back photo to post";

  function show(next: number) {
    if (count === 0) {
      return;
    }

    setIndex((next + count) % count);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="space-y-1.5">
        {multiple ? (
          <p className="text-sm font-medium text-foreground">{count} images</p>
        ) : null}
        <div className="flex min-h-72 items-center justify-center border border-border bg-surface p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={alt}
            className="max-h-[28rem] w-full object-contain"
          />
        </div>
      </div>
      {multiple ? (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-foreground hover:bg-hover"
            aria-label="Show the previous photo"
            onClick={() => show(safeIndex - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-foreground hover:bg-hover"
            aria-label="Show the next photo"
            onClick={() => show(safeIndex + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
});
