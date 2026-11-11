"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createOnModelGenerationAction } from "@/actions/on-model-generations/create-on-model-generation";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import { libraryKeys, onModelGenerationKeys } from "@/lib/query/keys";
import type { CreateOnModelGenerationActionInput } from "@/schemas/on-model/on-model-generation.schema";

export const ON_MODEL_CREATE_MUTATION_KEY = [
  "on-model-generations",
  "create",
] as const;

export function useCreateOnModelGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ON_MODEL_CREATE_MUTATION_KEY,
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
      invalidateUsageSummary(queryClient);
    },
  });
}
