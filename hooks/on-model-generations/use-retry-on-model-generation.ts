"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { retryOnModelGenerationAction } from "@/actions/on-model-generations/retry-on-model-generation";
import { onModelGenerationKeys } from "@/lib/query/keys";

export function useRetryOnModelGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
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
    },
  });
}
