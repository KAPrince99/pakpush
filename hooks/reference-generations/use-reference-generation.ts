"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { REFERENCE_POLL_INTERVAL_MS } from "@/features/reference/constants";
import { isGenerationActive } from "@/features/generations/utils";
import { referenceGenerationKeys } from "@/lib/query/keys";
import { getReferenceGenerationQuery } from "@/server/queries/reference-generations/get-reference-generation";

export function useReferenceGeneration(generationId: string | null) {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: referenceGenerationKeys.detail(generationId ?? "none"),
    queryFn: () => getReferenceGenerationQuery(generationId!),
    enabled: isLoaded && isSignedIn && generationId !== null,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    refetchInterval: (query) => {
      const status = query.state.data?.status;

      if (status && isGenerationActive(status)) {
        return REFERENCE_POLL_INTERVAL_MS;
      }

      return false;
    },
  });
}
