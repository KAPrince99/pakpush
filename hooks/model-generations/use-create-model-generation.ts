"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createModelGenerationAction } from "@/actions/model-generations/create-model-generation";
import { libraryKeys, modelGenerationKeys } from "@/lib/query/keys";
import type { CreateModelGenerationActionInput } from "@/schemas/model-generation/model-generation.schema";

export function useCreateModelGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateModelGenerationActionInput) => {
      const result = await createModelGenerationAction(input);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (generation) => {
      queryClient.setQueryData(
        modelGenerationKeys.detail(generation.id),
        generation,
      );
      if (generation.status === "completed") {
        queryClient.invalidateQueries({ queryKey: libraryKeys.list() });
      }
    },
  });
}
