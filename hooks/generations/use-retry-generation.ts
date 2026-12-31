"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { retryGenerationAction } from "@/actions/generations/retry-generation";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import { generationKeys } from "@/lib/query/keys";

export function useRetryGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (generationId: string) => {
      const result = await retryGenerationAction(generationId);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (generation) => {
      queryClient.setQueryData(
        generationKeys.detail(generation.id),
        generation,
      );
      queryClient.invalidateQueries({ queryKey: generationKeys.list() });
      invalidateLibrary(queryClient);
      invalidateUsageSummary(queryClient);
    },
  });
}
