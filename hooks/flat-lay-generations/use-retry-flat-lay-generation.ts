"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import { AppError, toSafeError } from "@/lib/errors";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import { flatLayGenerationKeys } from "@/lib/query/keys";
import type { FlatLayGenerationView } from "@/types/flat-lay-generation";

export const FLAT_LAY_RETRY_MUTATION_KEY = [
  "flat-lay-generations",
  "retry",
] as const;

async function postFlatLayRetry(
  generationId: string,
  idempotencyKey: string,
): Promise<FlatLayGenerationView> {
  const response = await fetch(
    `/api/flat-lay/generations/${generationId}/retry`,
    {
      method: "POST",
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
    },
  );

  const payload = (await response.json()) as {
    data?: FlatLayGenerationView;
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !payload.data) {
    throw new AppError(
      payload.error?.message ?? "Unable to retry Flat Lay.",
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

export function useRetryFlatLayGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: FLAT_LAY_RETRY_MUTATION_KEY,
    mutationFn: async (generationId: string) => {
      try {
        return await postFlatLayRetry(generationId, crypto.randomUUID());
      } catch (error) {
        throw error instanceof AppError
          ? error
          : new AppError(toSafeError(error).message);
      }
    },
    onSuccess: (generation) => {
      queryClient.setQueryData(
        flatLayGenerationKeys.detail(generation.id),
        generation,
      );

      if (generation.batchId) {
        queryClient.setQueryData<FlatLayGenerationView[]>(
          flatLayGenerationKeys.batch(generation.batchId),
          (siblings) => {
            if (!siblings) {
              return siblings;
            }

            const exists = siblings.some(
              (sibling) => sibling.id === generation.id,
            );

            return exists
              ? siblings.map((sibling) =>
                  sibling.id === generation.id ? generation : sibling,
                )
              : [...siblings, generation];
          },
        );
        void queryClient.invalidateQueries({
          queryKey: flatLayGenerationKeys.batch(generation.batchId),
        });
      }

      invalidateLibrary(queryClient);
      invalidateUsageSummary(queryClient);
    },
  });
}
