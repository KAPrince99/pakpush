"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import { AppError, toSafeError } from "@/lib/errors";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import { imageReferenceGenerationKeys } from "@/lib/query/keys";
import type { ImageReferenceGenerationView } from "@/types/image-reference-generation";

export const IMAGE_REFERENCE_RETRY_MUTATION_KEY = [
  "image-reference-generations",
  "retry",
] as const;

async function postImageReferenceRetry(
  generationId: string,
  idempotencyKey: string,
): Promise<ImageReferenceGenerationView> {
  const response = await fetch(
    `/api/image-reference/generations/${generationId}/retry`,
    {
      method: "POST",
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
    },
  );

  const payload = (await response.json()) as {
    data?: ImageReferenceGenerationView;
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !payload.data) {
    throw new AppError(
      payload.error?.message ?? "Unable to retry Image Reference.",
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

export function useRetryImageReferenceGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: IMAGE_REFERENCE_RETRY_MUTATION_KEY,
    mutationFn: async (generationId: string) => {
      try {
        return await postImageReferenceRetry(generationId, crypto.randomUUID());
      } catch (error) {
        throw error instanceof AppError
          ? error
          : new AppError(toSafeError(error).message);
      }
    },
    onSuccess: (generation) => {
      queryClient.setQueryData(
        imageReferenceGenerationKeys.detail(generation.id),
        generation,
      );
      invalidateLibrary(queryClient);
      invalidateUsageSummary(queryClient);
    },
  });
}
