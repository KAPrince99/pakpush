"use client";

import { Check, Layers, Trash2 } from "lucide-react";
import { AppImage } from "@/components/ui/app-image";
import { cn } from "@/lib/utils";
import type { SucceededBufferPublish } from "@/types/buffer-publish-history";

function SelectionMark({ selected }: { selected: boolean }) {
  return (
    <span
      className={cn(
        "flex size-6 items-center justify-center rounded-full border-2 shadow-sm transition-colors",
        selected
          ? "border-white bg-foreground text-background"
          : "border-white/90 bg-black/35 text-white/0",
      )}
    >
      <Check aria-hidden strokeWidth={1.8} className="size-3.5" />
    </span>
  );
}

export function MediaPostsGrid({
  items,
  selectedIds,
  selectionActive,
  onOpen,
  onToggleSelect,
  onDelete,
}: {
  items: SucceededBufferPublish[];
  selectedIds: ReadonlySet<string>;
  selectionActive: boolean;
  onOpen: (post: SucceededBufferPublish) => void;
  onToggleSelect: (post: SucceededBufferPublish) => void;
  onDelete: (post: SucceededBufferPublish) => void;
}) {
  return (
    <ul className="grid grid-cols-3 gap-0.5 sm:gap-1">
      {items.map((post, index) => {
        const multi = post.imageUrls.length > 1;
        const selected = selectedIds.has(post.attemptId);

        return (
          <li key={post.attemptId}>
            <div
              className={cn(
                "group relative aspect-square w-full overflow-hidden bg-white",
                selected && "ring-2 ring-inset ring-foreground",
                "focus-within:ring-2 focus-within:ring-foreground focus-within:ring-offset-2 focus-within:ring-offset-background",
              )}
            >
              <button
                type="button"
                className="absolute inset-0 z-0"
                aria-pressed={selectionActive ? selected : undefined}
                aria-label={
                  selectionActive
                    ? selected
                      ? "Deselect post"
                      : "Select post"
                    : post.caption.trim()
                      ? `View post: ${post.caption.trim().slice(0, 80)}`
                      : "View post"
                }
                onClick={() => {
                  if (selectionActive) {
                    onToggleSelect(post);
                    return;
                  }
                  onOpen(post);
                }}
              >
                <AppImage
                  src={post.imageUrl}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 33vw, 280px"
                  className="object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                  priority={index < 6}
                />
                <span
                  className={cn(
                    "pointer-events-none absolute inset-0 transition-colors",
                    selected
                      ? "bg-black/35"
                      : "bg-black/0 group-hover:bg-black/25",
                  )}
                />
              </button>

              {selectionActive ? (
                <button
                  type="button"
                  aria-label={selected ? "Deselect post" : "Select post"}
                  aria-pressed={selected}
                  className="absolute left-1.5 top-1.5 z-10"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onToggleSelect(post);
                  }}
                >
                  <SelectionMark selected={selected} />
                </button>
              ) : (
                <button
                  type="button"
                  aria-label="Select post"
                  className={cn(
                    "absolute left-1.5 top-1.5 z-10",
                    "opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100",
                    "transition-opacity focus-visible:opacity-100",
                  )}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onToggleSelect(post);
                  }}
                >
                  <SelectionMark selected={false} />
                </button>
              )}

              {!selectionActive ? (
                <button
                  type="button"
                  aria-label="Delete post"
                  title="Delete"
                  className={cn(
                    "absolute right-1.5 top-1.5 z-10 flex size-8 items-center justify-center rounded-full bg-black/65 text-white",
                    "opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100",
                    "transition-opacity hover:bg-black/80 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                  )}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onDelete(post);
                  }}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              ) : null}

              {multi ? (
                <span
                  className="pointer-events-none absolute bottom-1.5 right-1.5 z-[1] text-white drop-shadow"
                  aria-hidden
                >
                  <Layers className="size-4" />
                </span>
              ) : null}
              {post.format === "story" ? (
                <span className="pointer-events-none absolute bottom-1.5 left-1.5 z-[1] rounded bg-black/55 px-1.5 py-0.5 text-[0.625rem] font-medium uppercase tracking-wide text-white">
                  Story
                </span>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function MediaPostsGridSkeleton() {
  return (
    <div
      className="grid grid-cols-3 gap-0.5 sm:gap-1"
      aria-busy="true"
      aria-label="Loading posts"
    >
      {Array.from({ length: 9 }, (_, index) => (
        <div
          key={index}
          className="aspect-square animate-pulse bg-hover"
          aria-hidden
        />
      ))}
    </div>
  );
}
