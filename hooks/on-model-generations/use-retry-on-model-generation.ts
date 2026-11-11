"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { retryOnModelGenerationAction } from "@/actions/on-model-generations/retry-on-model-generation";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import { libraryKeys, onModelGenerationKeys } from "@/lib/query/keys";

export const ON_MODEL_RETRY_MUTATION_KEY = [
  "on-model-generations",
  "retry",
] as const;

export function useRetryOnModelGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ON_MODEL_RETRY_MUTATION_KEY,
    mutationFn: async (generationId: string) => {
      const result = await retryOnModelGenerationAction(generationId);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (generation) => {
      queryClient.setQueryData(
        onModelGenerationKeys.detail(generation.id),
        generation,
      );
      queryClient.invalidateQueries({ queryKey: libraryKeys.list() });
      invalidateUsageSummary(queryClient);
    },
  });
}
