"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  virtualTryOnCreateInputToFormData,
  type VirtualTryOnCreateClientInput,
} from "@/features/virtual-try-on/generation-input";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import { AppError, toSafeError } from "@/lib/errors";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import { virtualTryOnGenerationKeys } from "@/lib/query/keys";
import type { VirtualTryOnGenerationView } from "@/types/virtual-try-on-generation";

export const VIRTUAL_TRY_ON_CREATE_MUTATION_KEY = [
  "virtual-try-on-generations",
  "create",
] as const;

async function postVirtualTryOnGeneration(
  input: VirtualTryOnCreateClientInput,
  idempotencyKey: string,
): Promise<VirtualTryOnGenerationView> {
  const response = await fetch("/api/virtual-try-on/generations", {
    method: "POST",
    headers: {
      "Idempotency-Key": idempotencyKey,
    },
    body: virtualTryOnCreateInputToFormData(input),
  });

  const payload = (await response.json()) as {
    data?: VirtualTryOnGenerationView;
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !payload.data) {
    throw new AppError(
      payload.error?.message ?? "Unable to start Virtual Try-On.",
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

export function useCreateVirtualTryOnGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: VIRTUAL_TRY_ON_CREATE_MUTATION_KEY,
    mutationFn: async (input: VirtualTryOnCreateClientInput) => {
      try {
        return await postVirtualTryOnGeneration(input, crypto.randomUUID());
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
