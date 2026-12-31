"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteModelGenerationAction } from "@/actions/model-generations/delete-model-generation";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import { libraryKeys, modelGenerationKeys } from "@/lib/query/keys";

export function useDeleteModelGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (generationId: string) => {
      const result = await deleteModelGenerationAction(generationId);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: ({ id }) => {
      queryClient.removeQueries({ queryKey: modelGenerationKeys.detail(id) });
      queryClient.removeQueries({
        queryKey: libraryKeys.detail("model", id),
      });
      invalidateLibrary(queryClient);
    },
  });
}
