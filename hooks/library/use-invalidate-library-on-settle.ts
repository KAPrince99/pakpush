"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { shouldRefreshSettledGeneration } from "@/hooks/generations/generation-settle";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import type { GenerationStatus } from "@/types/generation";

const settledLibraryGenerationIds = new Set<string>();

/**
 * When a look finishes, including a look that is already done on the first
 * check, refresh Library and the publish image picker.
 */
export function useInvalidateLibraryOnSettle(
  generationId: string | null | undefined,
  status: GenerationStatus | null | undefined,
) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (
      shouldRefreshSettledGeneration(
        generationId,
        status,
        settledLibraryGenerationIds,
      )
    ) {
      invalidateLibrary(queryClient);
    }
  }, [generationId, queryClient, status]);
}
