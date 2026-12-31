"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { libraryKeys } from "@/lib/query/keys";
import { getLibraryItemQuery } from "@/server/queries/library/get-library-item";
import type { LibraryItem, LibraryItemKind } from "@/features/library/types";

export function useLibraryItem(
  kind: LibraryItemKind,
  id: string,
  initialItem?: LibraryItem,
) {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: libraryKeys.detail(kind, id),
    queryFn: () => getLibraryItemQuery(kind, id),
    enabled: isLoaded && isSignedIn && id.length > 0,
    initialData: initialItem,
    // Keep warm when seeded from the Library list or a prior visit.
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  });
}
