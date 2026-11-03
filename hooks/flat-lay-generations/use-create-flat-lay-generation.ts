"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFlatLayGenerationAction } from "@/actions/flat-lay-generations/create-flat-lay-generation";
import { flatLayGenerationKeys, libraryKeys } from "@/lib/query/keys";
import type { CreateFlatLayGenerationActionInput } from "@/schemas/flat-lay/flat-lay-generation.schema";

export function useCreateFlatLayGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateFlatLayGenerationActionInput) => {
      const result = await createFlatLayGenerationAction(input);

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
    },
  });
}
