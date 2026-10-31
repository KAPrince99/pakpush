"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createOnModelGenerationAction } from "@/actions/on-model-generations/create-on-model-generation";
import { libraryKeys, onModelGenerationKeys } from "@/lib/query/keys";
import type { CreateOnModelGenerationActionInput } from "@/schemas/on-model/on-model-generation.schema";

export function useCreateOnModelGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateOnModelGenerationActionInput) => {
      const result = await createOnModelGenerationAction(input);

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
    },
  });
}
