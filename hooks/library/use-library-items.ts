"use client";

import { useAuth } from "@clerk/nextjs";
import { useInfiniteQuery } from "@tanstack/react-query";
import { LIBRARY_PAGE_SIZE } from "@/features/library/constants";
import type { LibraryItemsPage } from "@/features/library/types";
import { libraryKeys } from "@/lib/query/keys";
import { listLibraryItemsQuery } from "@/server/queries/library/list-library-items";

export { LIBRARY_PAGE_SIZE };

export function useLibraryItems(initialPage?: LibraryItemsPage) {
  const { isLoaded, isSignedIn } = useAuth();

  return useInfiniteQuery({
    queryKey: libraryKeys.list(),
    queryFn: ({ pageParam }) =>
      listLibraryItemsQuery({
        limit: LIBRARY_PAGE_SIZE,
        offset: pageParam,
      }),
    initialPageParam: 0,
    initialData: initialPage
      ? { pages: [initialPage], pageParams: [0] }
      : undefined,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.hasMore ? allPages.length * LIBRARY_PAGE_SIZE : undefined,
    enabled: isLoaded && isSignedIn,
    staleTime: initialPage ? 30_000 : 0,
    retry: 1,
  });
}
