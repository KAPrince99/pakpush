"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteCampaignGenerationAction } from "@/actions/campaign-generations/delete-campaign-generation";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import { campaignGenerationKeys, libraryKeys } from "@/lib/query/keys";

export function useDeleteCampaignGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (generationId: string) => {
      const result = await deleteCampaignGenerationAction(generationId);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: ({ id }) => {
      queryClient.removeQueries({
        queryKey: campaignGenerationKeys.detail(id),
      });
      queryClient.removeQueries({
        queryKey: libraryKeys.detail("campaign", id),
      });
      invalidateLibrary(queryClient);
    },
  });
}
