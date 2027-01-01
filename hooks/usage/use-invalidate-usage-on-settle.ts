"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { shouldRefreshSettledGeneration } from "@/hooks/generations/generation-settle";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import type { GenerationStatus } from "@/types/generation";

const settledUsageGenerationIds = new Set<string>();

/**
 * When a look finishes, including a look that is already done on the first
 * check, refresh header/Usage credits (settle or release may have run).
 */
export function useInvalidateUsageOnSettle(
  generationId: string | null | undefined,
  status: GenerationStatus | null | undefined,
) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (
      shouldRefreshSettledGeneration(
        generationId,
        status,
        settledUsageGenerationIds,
      )
    ) {
      invalidateUsageSummary(queryClient);
    }
  }, [generationId, queryClient, status]);
}
