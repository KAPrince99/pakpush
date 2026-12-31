"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteFlatLayGenerationAction } from "@/actions/flat-lay-generations/delete-flat-lay-generation";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import { flatLayGenerationKeys, libraryKeys } from "@/lib/query/keys";

export function useDeleteFlatLayGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (generationId: string) => {
      const result = await deleteFlatLayGenerationAction(generationId);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: ({ id, batchId, deletedIds }) => {
      for (const deletedId of deletedIds) {
        queryClient.removeQueries({
          queryKey: flatLayGenerationKeys.detail(deletedId),
        });
        queryClient.removeQueries({
          queryKey: libraryKeys.detail("flat-lay", deletedId),
        });
      }

      queryClient.removeQueries({
        queryKey: flatLayGenerationKeys.detail(id),
      });
      queryClient.removeQueries({
        queryKey: libraryKeys.detail("flat-lay", id),
      });

      if (batchId) {
        queryClient.removeQueries({
          queryKey: flatLayGenerationKeys.batch(batchId),
        });
      }

      invalidateLibrary(queryClient);
    },
  });
}
