"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { arrivalClass } from "@/features/apps/arrival";
import { LIBRARY_PAGE_SIZE } from "@/features/library/constants";
import { LibraryCard } from "@/features/library/components/library-card";
import { LibraryDeleteDialog } from "@/features/library/components/library-delete-dialog";
import { LibraryEmptyState } from "@/features/library/components/library-empty-state";
import { LibraryErrorState } from "@/features/library/components/library-error-state";
import { LibraryLoadMoreSentinel } from "@/features/library/components/library-load-more-sentinel";
import { LibrarySearchInput } from "@/features/library/components/library-search-input";
import { LibrarySelectionToolbar } from "@/features/library/components/library-selection-toolbar";
import { LibrarySkeleton } from "@/features/library/components/library-skeleton";
import {
  DEFAULT_LIBRARY_LIST_FILTERS,
  hasActiveLibraryListFilters,
  type LibraryListFilters,
} from "@/features/library/list-filters";
import type { LibraryItem, LibraryItemsPage } from "@/features/library/types";
import {
  getLibraryDownloadFiles,
  getLibraryItemKey,
} from "@/features/library/utils";
import { useDeleteLibraryItems } from "@/hooks/library/use-delete-library-items";
import { useLibraryItems } from "@/hooks/library/use-library-items";
import { useLibraryListFilters } from "@/hooks/library/use-library-list-filters";
import { useDownloadImage } from "@/hooks/use-download-image";
import { libraryKeys } from "@/lib/query/keys";

export function LibraryView({
  initialPage,
  initialFilters = DEFAULT_LIBRARY_LIST_FILTERS,
}: {
  initialPage?: LibraryItemsPage;
  initialFilters?: LibraryListFilters;
}) {
  const queryClient = useQueryClient();
  const { filters, searchDraft, changeSearch, clearSearch } =
    useLibraryListFilters(initialFilters);
  const {
    data,
    isBrowseLoading,
    isError,
    isSuccess,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useLibraryItems(initialPage, filters, initialFilters);
  const deleteLibraryItems = useDeleteLibraryItems();
  const {
    downloadMany,
    isDownloading,
    error: downloadError,
  } = useDownloadImage();
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isSelectingAll, setIsSelectingAll] = useState(false);
  const filtersActive = hasActiveLibraryListFilters(filters);

  const items = (() => {
    const flattened = data?.pages.flatMap((page) => page.items) ?? [];
    const seen = new Set<string>();
    return flattened.filter((item) => {
      const key = getLibraryItemKey(item);
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  })();

  // Seed detail cache so card → detail often paints from memory.
  useEffect(() => {
    for (const item of items) {
      queryClient.setQueryData(libraryKeys.detail(item.kind, item.id), item);
    }
  }, [items, queryClient]);

  useEffect(() => {
    setSelectedKeys(new Set());
    setIsConfirmingDelete(false);
    setIsSelectingAll(false);
  }, [filters.tool, filters.q]);

  const selectedItems = items.filter((item) =>
    selectedKeys.has(getLibraryItemKey(item)),
  );
  const selectionActive = selectedItems.length > 0;
  const allMatchingSelected =
    items.length > 0 &&
    selectedItems.length === items.length &&
    !hasNextPage;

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
    setIsSelectingAll(false);
    deleteLibraryItems.reset();
  }

  async function toggleSelectAll() {
    if (allMatchingSelected) {
      clearSelection();
      return;
    }

    setIsSelectingAll(true);
    try {
      let latest = data;
      let more = Boolean(hasNextPage);

      while (more) {
        const result = await fetchNextPage();
        if (result.isError) {
          break;
        }
        latest = result.data ?? latest;
        const pages = latest?.pages ?? [];
        const last = pages[pages.length - 1];
        more = Boolean(last?.hasMore);
      }

      const allItems = latest?.pages.flatMap((page) => page.items) ?? items;
      const keys = new Set<string>();
      for (const item of allItems) {
        keys.add(getLibraryItemKey(item));
      }
      setSelectedKeys(keys);
    } finally {
      setIsSelectingAll(false);
    }
  }

  function handleBulkDownload() {
    const files = selectedItems.flatMap(getLibraryDownloadFiles);
    if (files.length === 0) {
      return;
    }
    void downloadMany(files);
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
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain bg-white">
      <div className="mx-auto w-full max-w-6xl px-4 pb-8 pt-0 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Library</h1>
            {selectionActive ? (
              <p className="mt-1 text-sm text-muted">
                {selectedItems.length} selected
              </p>
            ) : null}
          </div>

          <LibrarySelectionToolbar
            selectedCount={selectedItems.length}
            allVisibleSelected={allMatchingSelected}
            isSelectingAll={isSelectingAll}
            isDownloading={isDownloading}
            downloadError={downloadError}
            onToggleSelectAll={() => {
              void toggleSelectAll();
            }}
            onClear={clearSelection}
            onDownload={handleBulkDownload}
            onDelete={() => {
              deleteLibraryItems.reset();
              setIsConfirmingDelete(true);
            }}
          />
        </div>

        <div className="mb-6">
          <LibrarySearchInput
            value={searchDraft}
            onChange={changeSearch}
            onClear={clearSearch}
          />
        </div>

        {isBrowseLoading ? (
          <LibrarySkeleton />
        ) : isError ? (
          <LibraryErrorState onRetry={() => refetch()} />
        ) : isSuccess && items.length === 0 ? (
          <LibraryEmptyState hasActiveFilters={filtersActive} />
        ) : items.length === 0 ? (
          <LibrarySkeleton />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((item, index) => {
                const key = getLibraryItemKey(item);

                return (
                  <LibraryCard
                    key={key}
                    item={item}
                    eager={index < LIBRARY_PAGE_SIZE}
                    highPriority={index < 4}
                    selected={selectedKeys.has(key)}
                    selectionActive={selectionActive}
                    onToggleSelect={() => toggleSelect(item)}
                    className={arrivalClass(index + 1)}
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
    </div>
  );
}
