"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { retryImageReferenceGenerationAction } from "@/actions/image-reference-generations/retry-image-reference-generation";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import { imageReferenceGenerationKeys, libraryKeys } from "@/lib/query/keys";

export const IMAGE_REFERENCE_RETRY_MUTATION_KEY = [
  "image-reference-generations",
  "retry",
] as const;

export function useRetryImageReferenceGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: IMAGE_REFERENCE_RETRY_MUTATION_KEY,
    mutationFn: async (generationId: string) => {
      const result = await retryImageReferenceGenerationAction(generationId);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (generation) => {
      queryClient.setQueryData(
        imageReferenceGenerationKeys.detail(generation.id),
        generation,
      );
      queryClient.invalidateQueries({ queryKey: libraryKeys.list() });
      invalidateUsageSummary(queryClient);
    },
  });
}
