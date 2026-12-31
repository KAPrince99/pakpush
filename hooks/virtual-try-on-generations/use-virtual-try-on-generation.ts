"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { VIRTUAL_TRY_ON_POLL_INTERVAL_MS } from "@/features/virtual-try-on/constants";
import { isGenerationActive } from "@/features/generations/utils";
import { virtualTryOnGenerationKeys } from "@/lib/query/keys";
import { getVirtualTryOnGenerationQuery } from "@/server/queries/virtual-try-on-generations/get-virtual-try-on-generation";

export function useVirtualTryOnGeneration(generationId: string | null) {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: virtualTryOnGenerationKeys.detail(generationId ?? "none"),
    queryFn: () => getVirtualTryOnGenerationQuery(generationId!),
    enabled: isLoaded && isSignedIn && generationId !== null,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    refetchInterval: (query) => {
      const status = query.state.data?.status;

      if (status && isGenerationActive(status)) {
        return VIRTUAL_TRY_ON_POLL_INTERVAL_MS;
      }

      return false;
    },
  });
}
