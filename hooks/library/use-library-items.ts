"use client";

import { useAuth } from "@clerk/nextjs";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { LIBRARY_PAGE_SIZE } from "@/features/library/constants";
import {
  DEFAULT_LIBRARY_LIST_FILTERS,
  libraryListFiltersToQueryInput,
  libraryListFiltersToQueryKey,
  type LibraryListFilters,
} from "@/features/library/list-filters";
import type { LibraryItemsPage } from "@/features/library/types";
import { libraryKeys } from "@/lib/query/keys";
import { listLibraryItemsQuery } from "@/server/queries/library/list-library-items";

export { LIBRARY_PAGE_SIZE };

export function useLibraryItems(
  initialPage?: LibraryItemsPage,
  filters: LibraryListFilters = DEFAULT_LIBRARY_LIST_FILTERS,
  seedFilters: LibraryListFilters = DEFAULT_LIBRARY_LIST_FILTERS,
) {
  const { isLoaded, isSignedIn } = useAuth();
  const queryInput = libraryListFiltersToQueryInput(filters);
  const matchesSeed =
    filters.tool === seedFilters.tool && filters.q === seedFilters.q;
  const seeded = Boolean(initialPage && matchesSeed);
  const seedUpdatedAt = useMemo(
    () => (seeded ? Date.now() : undefined),
    // Capture once per seeded filter set — not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
    [seeded, seedFilters.tool, seedFilters.q],
  );

  const query = useInfiniteQuery({
    queryKey: libraryKeys.list(libraryListFiltersToQueryKey(filters)),
    queryFn: ({ pageParam }) =>
      listLibraryItemsQuery({
        limit: LIBRARY_PAGE_SIZE,
        offset: pageParam,
        tools: [...queryInput.tools],
        search: queryInput.search,
      }),
    initialPageParam: 0,
    // SSR seed only applies while browse filters still match the server fetch.
    initialData: seeded
      ? { pages: [initialPage!], pageParams: [0] }
      : undefined,
    // Treat the SSR page as fresh so enabling the query after Clerk loads
    // does not immediately refetch and remount the grid.
    initialDataUpdatedAt: seedUpdatedAt,
    placeholderData: keepPreviousData,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.hasMore ? allPages.length * LIBRARY_PAGE_SIZE : undefined,
    enabled: isLoaded && isSignedIn,
    // Keep list warm across navigations whether or not the page SSR'd a page.
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    retry: 1,
  });

  // If SSR (or a prior fetch) already seeded pages, paint them immediately —
  // don't block the grid on Clerk becoming ready (that caused reload waterfalls).
  const hasPages = query.data !== undefined;
  const isListLoading =
    !hasPages &&
    (!isLoaded ||
      (Boolean(isSignedIn) && (query.isLoading || query.isPending)));

  // Tab / search changes keep previous rows via placeholderData — surface the
  // box skeleton so filter fetches still feel intentional.
  const isBrowseLoading =
    isListLoading ||
    (query.isFetching &&
      !query.isFetchingNextPage &&
      query.isPlaceholderData);

  return {
    ...query,
    isListLoading,
    isBrowseLoading,
  };
}
