"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteOutfitGenerationAction } from "@/actions/outfit-generations/delete-outfit-generation";
import { libraryKeys, outfitGenerationKeys } from "@/lib/query/keys";

export function useDeleteOutfitGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (generationId: string) => {
      const result = await deleteOutfitGenerationAction(generationId);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: ({ id }) => {
      queryClient.removeQueries({
        queryKey: outfitGenerationKeys.detail(id),
      });
      queryClient.removeQueries({
        queryKey: libraryKeys.detail("outfit", id),
      });
      queryClient.invalidateQueries({ queryKey: libraryKeys.list() });
    },
  });
}
