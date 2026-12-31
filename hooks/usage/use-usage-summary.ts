"use client";

import { useQuery } from "@tanstack/react-query";
import { getUsageSummaryAction } from "@/actions/usage/get-usage-summary";
import type { UsagePeriod } from "@/features/usage/constants";
import { usageKeys } from "@/lib/query/keys";

export function useUsageSummary(period: UsagePeriod, enabled = true) {
  return useQuery({
    queryKey: usageKeys.summary(period),
    enabled,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    queryFn: async () => {
      const result = await getUsageSummaryAction(period);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
  });
}
