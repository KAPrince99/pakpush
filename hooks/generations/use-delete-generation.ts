"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteGenerationAction } from "@/actions/generations/delete-generation";
import { generationKeys, libraryKeys } from "@/lib/query/keys";

export function useDeleteGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (generationId: string) => {
      const result = await deleteGenerationAction(generationId);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: ({ id }) => {
      queryClient.removeQueries({ queryKey: generationKeys.detail(id) });
      queryClient.removeQueries({
        queryKey: libraryKeys.detail("try-on", id),
      });
      queryClient.invalidateQueries({ queryKey: libraryKeys.list() });
      queryClient.invalidateQueries({ queryKey: generationKeys.library() });
      queryClient.invalidateQueries({ queryKey: generationKeys.list() });
    },
  });
}
