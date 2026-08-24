"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { APP_ROUTES } from "@/features/auth/constants";
import { LibraryCard } from "@/features/library/components/library-card";
import { LibraryDeleteDialog } from "@/features/library/components/library-delete-dialog";
import { LibrarySkeleton } from "@/features/library/components/library-skeleton";
import type { LibraryItem } from "@/features/library/types";
import { getLibraryItemKey } from "@/features/library/utils";
import { useDeleteLibraryItems } from "@/hooks/library/use-delete-library-items";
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
  const deleteLibraryItems = useDeleteLibraryItems();
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const items = data?.pages.flatMap((page) => page.items) ?? [];
  const selectedItems = items.filter((item) =>
    selectedKeys.has(getLibraryItemKey(item)),
  );
  const selectionActive = selectedItems.length > 0;
  const allVisibleSelected =
    items.length > 0 && selectedItems.length === items.length;

  function toggleSelect(item: LibraryItem) {
    const key = getLibraryItemKey(item);

    setSelectedKeys((current) => {
      const next = new Set(current);

      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }

      return next;
    });
  }

  function clearSelection() {
    setSelectedKeys(new Set());
    setIsConfirmingDelete(false);
    deleteLibraryItems.reset();
  }

  function toggleSelectAll() {
    if (allVisibleSelected) {
      clearSelection();
      return;
    }

    setSelectedKeys(new Set(items.map(getLibraryItemKey)));
  }

  function handleConfirmDelete() {
    deleteLibraryItems.mutate(selectedItems, {
      onSuccess: ({ deleted, failedCount }) => {
        setSelectedKeys((current) => {
          const next = new Set(current);

          for (const item of deleted) {
            next.delete(getLibraryItemKey(item));
          }

          return next;
        });

        if (failedCount === 0) {
          setIsConfirmingDelete(false);
        }
      },
    });
  }

  const deleteError = deleteLibraryItems.isPending
    ? null
    : deleteLibraryItems.isError
      ? "Unable to delete the selected generations. Please try again."
      : deleteLibraryItems.data && deleteLibraryItems.data.failedCount > 0
        ? `Deleted some generations, but ${deleteLibraryItems.data.failedCount} could not be removed.`
        : null;

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Library</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {selectionActive
              ? `${selectedItems.length} selected`
              : "Your completed try-ons and model portraits."}
          </p>
        </div>

        {selectionActive ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={toggleSelectAll}>
              {allVisibleSelected ? "Deselect all" : "Select all"}
            </Button>
            <Button variant="secondary" size="sm" onClick={clearSelection}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                deleteLibraryItems.reset();
                setIsConfirmingDelete(true);
              }}
              className="bg-red-600 text-white hover:bg-red-500 dark:bg-red-600 dark:text-white dark:hover:bg-red-500"
            >
              Delete
            </Button>
          </div>
        ) : null}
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
            {items.map((item) => {
              const key = getLibraryItemKey(item);

              return (
                <LibraryCard
                  key={key}
                  item={item}
                  selected={selectedKeys.has(key)}
                  selectionActive={selectionActive}
                  onToggleSelect={() => toggleSelect(item)}
                />
              );
            })}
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

      {isConfirmingDelete ? (
        <LibraryDeleteDialog
          count={selectedItems.length}
          isDeleting={deleteLibraryItems.isPending}
          error={deleteError}
          onCancel={() => {
            if (!deleteLibraryItems.isPending) {
              deleteLibraryItems.reset();
              setIsConfirmingDelete(false);
            }
          }}
          onConfirm={handleConfirmDelete}
        />
      ) : null}
    </div>
  );
}
