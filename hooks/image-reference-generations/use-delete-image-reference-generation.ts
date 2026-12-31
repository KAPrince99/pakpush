"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteImageReferenceGenerationAction } from "@/actions/image-reference-generations/delete-image-reference-generation";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import { libraryKeys, imageReferenceGenerationKeys } from "@/lib/query/keys";

export function useDeleteImageReferenceGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (generationId: string) => {
      const result = await deleteImageReferenceGenerationAction(generationId);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: ({ id }) => {
      queryClient.removeQueries({
        queryKey: imageReferenceGenerationKeys.detail(id),
      });
      queryClient.removeQueries({
        queryKey: libraryKeys.detail("image-reference", id),
      });
      invalidateLibrary(queryClient);
    },
  });
}
