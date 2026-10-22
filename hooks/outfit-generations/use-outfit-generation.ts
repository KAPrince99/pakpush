"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { OUTFIT_POLL_INTERVAL_MS } from "@/features/outfit-reference/constants";
import { isGenerationActive } from "@/features/generations/utils";
import { outfitGenerationKeys } from "@/lib/query/keys";
import { getOutfitGenerationQuery } from "@/server/queries/outfit-generations/get-outfit-generation";

export function useOutfitGeneration(generationId: string | null) {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: outfitGenerationKeys.detail(generationId ?? "none"),
    queryFn: () => getOutfitGenerationQuery(generationId!),
    enabled: isLoaded && isSignedIn && generationId !== null,
    refetchInterval: (query) => {
      const status = query.state.data?.status;

      if (status && isGenerationActive(status)) {
        return OUTFIT_POLL_INTERVAL_MS;
      }

      return false;
    },
  });
}
