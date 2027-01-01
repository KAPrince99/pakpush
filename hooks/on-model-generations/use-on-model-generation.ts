"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { ON_MODEL_POLL_INTERVAL_MS } from "@/features/on-model/constants";
import { isGenerationActive } from "@/features/generations/utils";
import { onModelGenerationKeys } from "@/lib/query/keys";
import { getOnModelGenerationQuery } from "@/server/queries/on-model-generations/get-on-model-generation";

export function useOnModelGeneration(generationId: string | null) {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: onModelGenerationKeys.detail(generationId ?? "none"),
    queryFn: () => getOnModelGenerationQuery(generationId!),
    enabled: isLoaded && isSignedIn && generationId !== null,
    staleTime: Infinity,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    refetchInterval: (query) => {
      const status = query.state.data?.status;

      if (status && isGenerationActive(status)) {
        return ON_MODEL_POLL_INTERVAL_MS;
      }

      return false;
    },
  });
}
