"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { isGenerationActive } from "@/features/generations/utils";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import type { GenerationStatus } from "@/types/generation";

/**
 * When a polled generation leaves an active status (completed/failed),
 * refresh Library and the publish image picker.
 */
export function useInvalidateLibraryOnSettle(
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
      invalidateLibrary(queryClient);
    }
  }, [queryClient, status]);
}
