"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createImageReferenceGenerationAction } from "@/actions/image-reference-generations/create-image-reference-generation";
import { libraryKeys, imageReferenceGenerationKeys } from "@/lib/query/keys";
import type { CreateImageReferenceGenerationActionInput } from "@/schemas/image-reference/image-reference-generation.schema";

export function useCreateImageReferenceGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateImageReferenceGenerationActionInput) => {
      const result = await createImageReferenceGenerationAction(input);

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
    },
  });
}
