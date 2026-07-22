"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createCampaignGenerationAction } from "@/actions/campaign-generations/create-campaign-generation";
import { campaignGenerationKeys, libraryKeys } from "@/lib/query/keys";
import type { CreateCampaignGenerationActionInput } from "@/schemas/campaign/campaign-generation.schema";

export function useCreateCampaignGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateCampaignGenerationActionInput) => {
      const result = await createCampaignGenerationAction(input);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (generation) => {
      queryClient.setQueryData(
        campaignGenerationKeys.detail(generation.id),
        generation,
      );
      queryClient.invalidateQueries({ queryKey: libraryKeys.list() });
    },
  });
}
