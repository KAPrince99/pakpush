"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { retryFlatLayGenerationAction } from "@/actions/flat-lay-generations/retry-flat-lay-generation";
import { flatLayGenerationKeys } from "@/lib/query/keys";

export function useRetryFlatLayGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (generationId: string) => {
      const result = await retryFlatLayGenerationAction(generationId);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (generation) => {
      queryClient.setQueryData(
        flatLayGenerationKeys.detail(generation.id),
        generation,
      );
    },
  });
}
