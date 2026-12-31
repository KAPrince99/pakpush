"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { MODEL_GENERATION_POLL_INTERVAL_MS } from "@/features/model-generation/constants";
import { isGenerationActive } from "@/features/generations/utils";
import { modelGenerationKeys } from "@/lib/query/keys";
import { getModelGenerationQuery } from "@/server/queries/model-generations/get-model-generation";

export function useModelGeneration(generationId: string | null) {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: modelGenerationKeys.detail(generationId ?? "none"),
    queryFn: () => getModelGenerationQuery(generationId!),
    enabled: isLoaded && isSignedIn && generationId !== null,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    refetchInterval: (query) => {
      const status = query.state.data?.status;

      if (status && isGenerationActive(status)) {
        return MODEL_GENERATION_POLL_INTERVAL_MS;
      }

      return false;
    },
  });
}
