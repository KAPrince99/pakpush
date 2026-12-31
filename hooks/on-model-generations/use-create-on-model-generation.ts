"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  onModelCreateInputToFormData,
  type OnModelCreateClientInput,
} from "@/features/on-model/generation-input";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import { AppError, toSafeError } from "@/lib/errors";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import { onModelGenerationKeys } from "@/lib/query/keys";
import type { OnModelGenerationView } from "@/types/on-model-generation";

export const ON_MODEL_CREATE_MUTATION_KEY = [
  "on-model-generations",
  "create",
] as const;

async function postOnModelGeneration(
  input: OnModelCreateClientInput,
  idempotencyKey: string,
): Promise<OnModelGenerationView> {
  const response = await fetch("/api/on-model/generations", {
    method: "POST",
    headers: {
      "Idempotency-Key": idempotencyKey,
    },
    body: onModelCreateInputToFormData(input),
  });

  const payload = (await response.json()) as {
    data?: OnModelGenerationView;
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !payload.data) {
    throw new AppError(
      payload.error?.message ?? "Unable to start On-Model.",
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

export function useCreateOnModelGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ON_MODEL_CREATE_MUTATION_KEY,
    mutationFn: async (input: OnModelCreateClientInput) => {
      try {
        return await postOnModelGeneration(input, crypto.randomUUID());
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
