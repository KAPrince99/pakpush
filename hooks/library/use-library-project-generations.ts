"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import type { LibraryItemKind } from "@/features/library/types";
import { libraryKeys } from "@/lib/query/keys";
import { listLibraryProjectGenerationsQuery } from "@/server/queries/library/list-library-project-generations";

export function useLibraryProjectGenerations(
  kind: LibraryItemKind,
  projectId: string | null | undefined,
) {
  const { isLoaded, isSignedIn } = useAuth();
  const enabled =
    isLoaded && isSignedIn && Boolean(projectId) &&
    (kind === "flat-lay" ||
      kind === "on-model" ||
      kind === "image-reference" ||
      kind === "try-on");

  return useQuery({
    queryKey: libraryKeys.projectGenerations(kind, projectId ?? "none"),
    queryFn: () => listLibraryProjectGenerationsQuery(kind, projectId!),
    enabled,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    retry: 1,
  });
}
