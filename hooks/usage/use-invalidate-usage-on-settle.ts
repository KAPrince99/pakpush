"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { isGenerationActive } from "@/features/generations/utils";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import type { GenerationStatus } from "@/types/generation";

/**
 * When a polled generation leaves an active status (completed/failed),
 * refresh header/Usage credits (settle or release may have run).
 */
export function useInvalidateUsageOnSettle(
  status: GenerationStatus | null | undefined,
) {
  const queryClient = useQueryClient();
  const previousStatusRef = useRef<GenerationStatus | null | undefined>(status);

  useEffect(() => {
    const previous = previousStatusRef.current;
    previousStatusRef.current = status;

    if (!previous || !status || previous === status) {
      return;
    }

    if (
      isGenerationActive(previous) &&
      (status === "completed" || status === "failed")
    ) {
      invalidateUsageSummary(queryClient);
    }
  }, [queryClient, status]);
}
