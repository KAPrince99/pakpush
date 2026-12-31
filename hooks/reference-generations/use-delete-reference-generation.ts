"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteReferenceGenerationAction } from "@/actions/reference-generations/delete-reference-generation";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import { libraryKeys, referenceGenerationKeys } from "@/lib/query/keys";

export function useDeleteReferenceGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (generationId: string) => {
      const result = await deleteReferenceGenerationAction(generationId);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (_data, generationId) => {
      queryClient.removeQueries({
        queryKey: referenceGenerationKeys.detail(generationId),
      });
      queryClient.removeQueries({
        queryKey: libraryKeys.detail("reference", generationId),
      });
      invalidateLibrary(queryClient);
    },
  });
}
