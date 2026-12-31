"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import { AppError, toSafeError } from "@/lib/errors";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import { onModelGenerationKeys } from "@/lib/query/keys";
import type { OnModelGenerationView } from "@/types/on-model-generation";

export const ON_MODEL_RETRY_MUTATION_KEY = [
  "on-model-generations",
  "retry",
] as const;

async function postOnModelRetry(
  generationId: string,
  idempotencyKey: string,
): Promise<OnModelGenerationView> {
  const response = await fetch(
    `/api/on-model/generations/${generationId}/retry`,
    {
      method: "POST",
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
    },
  );

  const payload = (await response.json()) as {
    data?: OnModelGenerationView;
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !payload.data) {
    throw new AppError(
      payload.error?.message ?? "Unable to retry On-Model.",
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

export function useRetryOnModelGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ON_MODEL_RETRY_MUTATION_KEY,
    mutationFn: async (generationId: string) => {
      try {
        return await postOnModelRetry(generationId, crypto.randomUUID());
      } catch (error) {
        throw error instanceof AppError
          ? error
          : new AppError(toSafeError(error).message);
      }
    },
    onSuccess: (generation) => {
      queryClient.setQueryData(
        onModelGenerationKeys.detail(generation.id),
        generation,
      );
      invalidateLibrary(queryClient);
      invalidateUsageSummary(queryClient);
    },
  });
}
