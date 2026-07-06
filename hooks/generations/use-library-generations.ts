"use client";

import { useAuth } from "@clerk/nextjs";
import { useInfiniteQuery } from "@tanstack/react-query";
import { generationKeys } from "@/lib/query/keys";
import { listLibraryGenerationsQuery } from "@/server/queries/generations/list-library-generations";

export const LIBRARY_PAGE_SIZE = 12;

export function useLibraryGenerations() {
  const { isLoaded, isSignedIn } = useAuth();

  return useInfiniteQuery({
    queryKey: generationKeys.library(),
    queryFn: ({ pageParam }) =>
      listLibraryGenerationsQuery({
        limit: LIBRARY_PAGE_SIZE,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.hasMore ? allPages.length * LIBRARY_PAGE_SIZE : undefined,
    enabled: isLoaded && isSignedIn,
  });
}
