"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { retryFlatLayGenerationAction } from "@/actions/flat-lay-generations/retry-flat-lay-generation";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import { flatLayGenerationKeys, libraryKeys } from "@/lib/query/keys";

export const FLAT_LAY_RETRY_MUTATION_KEY = [
  "flat-lay-generations",
  "retry",
] as const;

export function useRetryFlatLayGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: FLAT_LAY_RETRY_MUTATION_KEY,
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
      queryClient.invalidateQueries({ queryKey: libraryKeys.list() });
      invalidateUsageSummary(queryClient);
    },
  });
}
