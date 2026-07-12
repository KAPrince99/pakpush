"use client";

import { useAuth } from "@clerk/nextjs";
import { useInfiniteQuery } from "@tanstack/react-query";
import { libraryKeys } from "@/lib/query/keys";
import { listLibraryItemsQuery } from "@/server/queries/library/list-library-items";

export const LIBRARY_PAGE_SIZE = 12;

export function useLibraryItems() {
  const { isLoaded, isSignedIn } = useAuth();

  return useInfiniteQuery({
    queryKey: libraryKeys.list(),
    queryFn: ({ pageParam }) =>
      listLibraryItemsQuery({
        limit: LIBRARY_PAGE_SIZE,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.hasMore ? allPages.length * LIBRARY_PAGE_SIZE : undefined,
    enabled: isLoaded && isSignedIn,
  });
}
