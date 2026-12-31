"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { generationKeys } from "@/lib/query/keys";
import { listGenerationsQuery } from "@/server/queries/generations/list-generations";

export function useGenerations(limit?: number) {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: generationKeys.list(),
    queryFn: () => listGenerationsQuery(limit),
    enabled: isLoaded && isSignedIn,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  });
}
