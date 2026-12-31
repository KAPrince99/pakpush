"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { CAMPAIGN_POLL_INTERVAL_MS } from "@/features/campaign/constants";
import { isGenerationActive } from "@/features/generations/utils";
import { campaignGenerationKeys } from "@/lib/query/keys";
import { getCampaignGenerationQuery } from "@/server/queries/campaign-generations/get-campaign-generation";

export function useCampaignGeneration(generationId: string | null) {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: campaignGenerationKeys.detail(generationId ?? "none"),
    queryFn: () => getCampaignGenerationQuery(generationId!),
    enabled: isLoaded && isSignedIn && generationId !== null,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    refetchInterval: (query) => {
      const status = query.state.data?.status;

      if (status && isGenerationActive(status)) {
        return CAMPAIGN_POLL_INTERVAL_MS;
      }

      return false;
    },
  });
}
