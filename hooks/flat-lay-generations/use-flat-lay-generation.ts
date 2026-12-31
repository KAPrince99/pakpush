"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { FLAT_LAY_POLL_INTERVAL_MS } from "@/features/flat-lay/constants";
import { isGenerationActive } from "@/features/generations/utils";
import { flatLayGenerationKeys } from "@/lib/query/keys";
import { getFlatLayGenerationQuery } from "@/server/queries/flat-lay-generations/get-flat-lay-generation";

export function useFlatLayGeneration(generationId: string | null) {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: flatLayGenerationKeys.detail(generationId ?? "none"),
    queryFn: () => getFlatLayGenerationQuery(generationId!),
    enabled: isLoaded && isSignedIn && generationId !== null,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    refetchInterval: (query) => {
      const status = query.state.data?.status;

      if (status && isGenerationActive(status)) {
        return FLAT_LAY_POLL_INTERVAL_MS;
      }

      return false;
    },
  });
}
