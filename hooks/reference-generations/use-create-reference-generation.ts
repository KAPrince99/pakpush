"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createReferenceGenerationAction } from "@/actions/reference-generations/create-reference-generation";
import { libraryKeys, referenceGenerationKeys } from "@/lib/query/keys";
import type { CreateReferenceGenerationActionInput } from "@/schemas/reference/reference-generation.schema";

export function useCreateReferenceGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateReferenceGenerationActionInput) => {
      const result = await createReferenceGenerationAction(input);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (generation) => {
      queryClient.setQueryData(
        referenceGenerationKeys.detail(generation.id),
        generation,
      );
      queryClient.invalidateQueries({ queryKey: libraryKeys.list() });
    },
  });
}
