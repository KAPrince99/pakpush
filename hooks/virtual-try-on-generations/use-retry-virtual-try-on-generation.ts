"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import { AppError, toSafeError } from "@/lib/errors";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import { virtualTryOnGenerationKeys } from "@/lib/query/keys";
import type { VirtualTryOnGenerationView } from "@/types/virtual-try-on-generation";

export const VIRTUAL_TRY_ON_RETRY_MUTATION_KEY = [
  "virtual-try-on-generations",
  "retry",
] as const;

async function postVirtualTryOnRetry(
  generationId: string,
  idempotencyKey: string,
): Promise<VirtualTryOnGenerationView> {
  const response = await fetch(
    `/api/virtual-try-on/generations/${generationId}/retry`,
    {
      method: "POST",
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
    },
  );

  const payload = (await response.json()) as {
    data?: VirtualTryOnGenerationView;
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !payload.data) {
    throw new AppError(
      payload.error?.message ?? "Unable to retry Virtual Try-On.",
      payload.error?.code === "UNAUTHORIZED"
        ? "UNAUTHORIZED"
        : payload.error?.code === "CONFLICT"
          ? "CONFLICT"
          : "VALIDATION",
      response.status,
    );
  }

  return payload.data;
}

export function useRetryVirtualTryOnGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: VIRTUAL_TRY_ON_RETRY_MUTATION_KEY,
    mutationFn: async (generationId: string) => {
      try {
        return await postVirtualTryOnRetry(generationId, crypto.randomUUID());
      } catch (error) {
        throw error instanceof AppError
          ? error
          : new AppError(toSafeError(error).message);
      }
    },
    onSuccess: (generation) => {
      queryClient.setQueryData(
        virtualTryOnGenerationKeys.detail(generation.id),
        generation,
      );
      invalidateLibrary(queryClient);
      invalidateUsageSummary(queryClient);
    },
  });
}
