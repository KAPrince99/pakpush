"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  imageReferenceCreateInputToFormData,
  type ImageReferenceCreateClientInput,
} from "@/features/image-reference/generation-input";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import { AppError, toSafeError } from "@/lib/errors";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import { imageReferenceGenerationKeys } from "@/lib/query/keys";
import type { ImageReferenceGenerationView } from "@/types/image-reference-generation";

export const IMAGE_REFERENCE_CREATE_MUTATION_KEY = [
  "image-reference-generations",
  "create",
] as const;

async function postImageReferenceGeneration(
  input: ImageReferenceCreateClientInput,
  idempotencyKey: string,
): Promise<ImageReferenceGenerationView> {
  const response = await fetch("/api/image-reference/generations", {
    method: "POST",
    headers: {
      "Idempotency-Key": idempotencyKey,
    },
    body: imageReferenceCreateInputToFormData(input),
  });

  const payload = (await response.json()) as {
    data?: ImageReferenceGenerationView;
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !payload.data) {
    throw new AppError(
      payload.error?.message ?? "Unable to start Image Reference.",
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

export function useCreateImageReferenceGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: IMAGE_REFERENCE_CREATE_MUTATION_KEY,
    mutationFn: async (input: ImageReferenceCreateClientInput) => {
      try {
        return await postImageReferenceGeneration(input, crypto.randomUUID());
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
