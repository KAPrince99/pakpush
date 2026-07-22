"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { APP_ROUTES } from "@/features/auth/constants";
import { LibraryCard } from "@/features/library/components/library-card";
import { LibrarySkeleton } from "@/features/library/components/library-skeleton";
import { useLibraryItems } from "@/hooks/library/use-library-items";

function LibraryEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-16 text-center dark:border-zinc-700 dark:bg-zinc-900/50">
      <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
        No generations yet
      </h2>
      <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-600 dark:text-zinc-400">
        Completed try-ons and studio portraits will appear here. Open an app to
        create your first one.
      </p>
      <Link href={APP_ROUTES.apps} className="mt-6">
        <Button>Go to Apps</Button>
      </Link>
    </div>
  );
}

function LibraryLoadMoreSentinel({
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
}: {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
}) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const onLoadMoreRef = useRef(onLoadMore);
  const isFetchingRef = useRef(isFetchingNextPage);

  onLoadMoreRef.current = onLoadMore;
  isFetchingRef.current = isFetchingNextPage;

  useEffect(() => {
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
    // Re-attach when a page finishes so a still-visible sentinel can load again.
  }, [hasNextPage, isFetchingNextPage]);

  if (!hasNextPage && !isFetchingNextPage) {
    return null;
  }

  return (
    <div
      ref={sentinelRef}
      className="mt-8 flex justify-center py-2"
      aria-hidden={!isFetchingNextPage}
    >
      {isFetchingNextPage ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Loading more…</p>
      ) : (
        <span className="sr-only">Scroll for more</span>
      )}
    </div>
  );
}

export function LibraryView() {
  const {
    data,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useLibraryItems();

  const items = data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Library</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Your completed try-ons and model portraits.
        </p>
      </div>

      {isLoading ? (
        <LibrarySkeleton />
      ) : isError ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-16 text-center dark:border-zinc-700 dark:bg-zinc-900/50">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            We couldn&apos;t load your library.
          </p>
          <Button
            variant="secondary"
            className="mt-4"
            onClick={() => refetch()}
          >
            Try again
          </Button>
        </div>
      ) : items.length === 0 ? (
        <LibraryEmptyState />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((item) => (
              <LibraryCard key={`${item.kind}-${item.id}`} item={item} />
            ))}
          </div>

          <LibraryLoadMoreSentinel
            hasNextPage={Boolean(hasNextPage)}
            isFetchingNextPage={isFetchingNextPage}
            onLoadMore={() => {
              void fetchNextPage();
            }}
          />
        </>
      )}
    </div>
  );
}
