"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { IMAGE_REFERENCE_POLL_INTERVAL_MS } from "@/features/image-reference/constants";
import { isGenerationActive } from "@/features/generations/utils";
import { imageReferenceGenerationKeys } from "@/lib/query/keys";
import { getImageReferenceGenerationQuery } from "@/server/queries/image-reference-generations/get-image-reference-generation";

export function useImageReferenceGeneration(generationId: string | null) {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: imageReferenceGenerationKeys.detail(generationId ?? "none"),
    queryFn: () => getImageReferenceGenerationQuery(generationId!),
    enabled: isLoaded && isSignedIn && generationId !== null,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    refetchInterval: (query) => {
      const status = query.state.data?.status;

      if (status && isGenerationActive(status)) {
        return IMAGE_REFERENCE_POLL_INTERVAL_MS;
      }

      return false;
    },
  });
}
