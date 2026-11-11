"use client";

import { useEffect, useRef } from "react";
import { PakpushSpinner } from "@/components/brand/pakpush-spinner";

type LibraryLoadMoreSentinelProps = {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
};

export function LibraryLoadMoreSentinel({
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
}: LibraryLoadMoreSentinelProps) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const onLoadMoreRef = useRef(onLoadMore);
  const isFetchingRef = useRef(isFetchingNextPage);

  useEffect(() => {
    onLoadMoreRef.current = onLoadMore;
    isFetchingRef.current = isFetchingNextPage;

    const node = sentinelRef.current;

    if (!node || !hasNextPage) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;

        if (entry?.isIntersecting && !isFetchingRef.current) {
          onLoadMoreRef.current();
        }
      },
      {
        root: null,
        rootMargin: "240px 0px",
        threshold: 0,
      },
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [hasNextPage, isFetchingNextPage, onLoadMore]);

  if (!hasNextPage && !isFetchingNextPage) {
    return null;
  }

  return (
    <div
      ref={sentinelRef}
      className="mt-8 flex justify-center py-2"
      aria-hidden={!isFetchingNextPage}
      role={isFetchingNextPage ? "status" : undefined}
      aria-label={isFetchingNextPage ? "Loading more" : undefined}
    >
      {isFetchingNextPage ? (
        <PakpushSpinner tone="onSurface" />
      ) : (
        <span className="sr-only">Scroll for more</span>
      )}
    </div>
  );
}
