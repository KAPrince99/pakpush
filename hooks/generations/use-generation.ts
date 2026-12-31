"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { GENERATION_POLL_INTERVAL_MS } from "@/features/generations/constants";
import { isGenerationActive } from "@/features/generations/utils";
import { generationKeys } from "@/lib/query/keys";
import { getGenerationQuery } from "@/server/queries/generations/get-generation";

export function useGeneration(generationId: string | null) {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: generationKeys.detail(generationId ?? "none"),
    queryFn: () => getGenerationQuery(generationId!),
    enabled: isLoaded && isSignedIn && generationId !== null,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    refetchInterval: (query) => {
      const status = query.state.data?.status;

      if (status && isGenerationActive(status)) {
        return GENERATION_POLL_INTERVAL_MS;
      }

      return false;
    },
  });
}
