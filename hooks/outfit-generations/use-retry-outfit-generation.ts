"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { retryOutfitGenerationAction } from "@/actions/outfit-generations/retry-outfit-generation";
import { outfitGenerationKeys } from "@/lib/query/keys";

export function useRetryOutfitGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (generationId: string) => {
      const result = await retryOutfitGenerationAction(generationId);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (generation) => {
      queryClient.setQueryData(
        outfitGenerationKeys.detail(generation.id),
        generation,
      );
    },
  });
}
