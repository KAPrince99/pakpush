"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createOutfitGenerationAction } from "@/actions/outfit-generations/create-outfit-generation";
import { libraryKeys, outfitGenerationKeys } from "@/lib/query/keys";
import type { CreateOutfitGenerationActionInput } from "@/schemas/outfit/outfit-generation.schema";

export function useCreateOutfitGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateOutfitGenerationActionInput) => {
      const result = await createOutfitGenerationAction(input);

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
      queryClient.invalidateQueries({ queryKey: libraryKeys.list() });
    },
  });
}
