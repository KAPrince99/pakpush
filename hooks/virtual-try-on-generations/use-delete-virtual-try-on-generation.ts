"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteVirtualTryOnGenerationAction } from "@/actions/virtual-try-on-generations/delete-virtual-try-on-generation";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import { libraryKeys, virtualTryOnGenerationKeys } from "@/lib/query/keys";

export function useDeleteVirtualTryOnGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (generationId: string) => {
      const result = await deleteVirtualTryOnGenerationAction(generationId);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: ({ id }) => {
      queryClient.removeQueries({
        queryKey: virtualTryOnGenerationKeys.detail(id),
      });
      queryClient.removeQueries({
        queryKey: libraryKeys.detail("try-on", id),
      });
      invalidateLibrary(queryClient);
    },
  });
}
