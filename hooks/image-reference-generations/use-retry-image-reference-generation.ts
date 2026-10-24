"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { retryImageReferenceGenerationAction } from "@/actions/image-reference-generations/retry-image-reference-generation";
import { imageReferenceGenerationKeys } from "@/lib/query/keys";

export function useRetryImageReferenceGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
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
    },
  });
}
