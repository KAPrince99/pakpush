"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createGenerationAction } from "@/actions/generations/create-generation";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import { generationKeys } from "@/lib/query/keys";
import type { CreateGenerationActionInput } from "@/schemas/generations/generation.schema";

export function useCreateGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateGenerationActionInput) => {
      const result = await createGenerationAction(input);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (generation) => {
      queryClient.setQueryData(
        generationKeys.detail(generation.id),
        generation,
      );
      queryClient.invalidateQueries({ queryKey: generationKeys.list() });
      invalidateLibrary(queryClient);
      invalidateUsageSummary(queryClient);
    },
  });
}
