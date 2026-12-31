"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteOnModelGenerationAction } from "@/actions/on-model-generations/delete-on-model-generation";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import { libraryKeys, onModelGenerationKeys } from "@/lib/query/keys";

export function useDeleteOnModelGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (generationId: string) => {
      const result = await deleteOnModelGenerationAction(generationId);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: ({ id }) => {
      queryClient.removeQueries({
        queryKey: onModelGenerationKeys.detail(id),
      });
      queryClient.removeQueries({
        queryKey: libraryKeys.detail("on-model", id),
      });
      invalidateLibrary(queryClient);
    },
  });
}
