"use client";

import { useEffect, useMemo, useRef } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStudioPublishImages } from "@/hooks/studio/use-studio-publish-images";
import type { StudioPublishImage } from "@/lib/buffer/studio-publish-images";
import { cn } from "@/lib/utils";

type StudioOutputPickerProps = {
  selectionMode?: "single" | "multiple";
  selectedIds?: readonly string[];
  onSelect?: (image: StudioPublishImage) => void;
  onToggle?: (image: StudioPublishImage) => void;
  className?: string;
  emptyMessage?: string;
  errorMessage?: string;
};

function PickerSkeleton({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div
          // eslint-disable-next-line react/no-array-index-key
          key={index}
          className="aspect-square animate-pulse border border-border bg-hover"
        />
      ))}
    </>
  );
}

/**
 * Reusable paginated grid of every Flat Lay, On-Model, and Image Reference
 * output image (12 per page). Not tied to Buffer — use anywhere you need
 * to browse or pick Studio generations.
 */
export function StudioOutputPicker({
  selectionMode = "single",
  selectedIds = [],
  onSelect,
  onToggle,
  className,
  emptyMessage = "No Studio images yet. Generate one first.",
  errorMessage = "Could not load your images.",
}: StudioOutputPickerProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const selected = useMemo(() => new Set(selectedIds), [selectedIds]);
  const {
    data,
    isListLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useStudioPublishImages();

  const items = useMemo(() => {
    const flattened = data?.pages.flatMap((page) => page.items) ?? [];
    const seen = new Set<string>();

    return flattened.filter((item) => {
      if (seen.has(item.id)) {
        return false;
      }

      seen.add(item.id);
      return true;
    });
  }, [data]);

  useEffect(() => {
    const root = scrollRef.current;
    const sentinel = sentinelRef.current;

    if (!root || !sentinel || !hasNextPage) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;

        if (entry?.isIntersecting && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      {
        root,
        rootMargin: "0px",
        threshold: 0,
      },
    );

    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, items.length]);

  function handleItemClick(item: StudioPublishImage) {
    if (selectionMode === "multiple") {
      onToggle?.(item);
      return;
    }

    onSelect?.(item);
  }

  return (
    <div
      ref={scrollRef}
      className={cn("min-h-0 flex-1 overflow-y-auto", className)}
    >
      {isListLoading ? (
        <div className="grid grid-cols-2 gap-3">
          <PickerSkeleton count={6} />
        </div>
      ) : null}

      {isError ? (
        <div className="flex min-h-40 flex-col items-start justify-center gap-3">
          <p className="text-sm text-muted">{errorMessage}</p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void refetch()}
          >
            Try again
          </Button>
        </div>
      ) : null}

      {!isListLoading && !isError && items.length === 0 ? (
        <div className="flex min-h-40 items-center justify-center">
          <p className="text-sm text-muted">{emptyMessage}</p>
        </div>
      ) : null}

      {!isListLoading && !isError && items.length > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {items.map((item) => {
            const isSelected = selected.has(item.id);

            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={selectionMode === "multiple" ? isSelected : undefined}
                className={cn(
                  "group overflow-hidden border-2 bg-surface text-left transition-colors",
                  isSelected
                    ? "border-foreground"
                    : "border-border hover:border-foreground/40",
                )}
                aria-label={
                  selectionMode === "multiple"
                    ? isSelected
                      ? `Deselect ${item.label}`
                      : `Select ${item.label}`
                    : `Use ${item.label}`
                }
                onClick={() => handleItemClick(item)}
              >
                <div className="relative aspect-square bg-hover">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl}
                    alt={item.label}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-contain p-1.5 transition-transform group-hover:scale-[1.02]"
                  />
                  {selectionMode === "multiple" && isSelected ? (
                    <span className="absolute top-2 right-2 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-background">
                      <Check className="h-4 w-4" />
                    </span>
                  ) : null}
                </div>
              </button>
            );
          })}
          {isFetchingNextPage ? <PickerSkeleton count={4} /> : null}
          {hasNextPage ? (
            <div
              ref={sentinelRef}
              className="col-span-2 h-4 w-full"
              aria-hidden="true"
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
