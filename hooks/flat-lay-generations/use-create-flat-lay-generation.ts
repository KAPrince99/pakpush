"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  flatLayCreateInputToFormData,
  type FlatLayCreateClientInput,
} from "@/features/flat-lay/generation-input";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import { AppError, toSafeError } from "@/lib/errors";
import { invalidateLibrary } from "@/hooks/library/invalidate-library";
import { flatLayGenerationKeys } from "@/lib/query/keys";
import type { FlatLayGenerationView } from "@/types/flat-lay-generation";

export const FLAT_LAY_CREATE_MUTATION_KEY = [
  "flat-lay-generations",
  "create",
] as const;

async function postFlatLayGeneration(
  input: FlatLayCreateClientInput,
  idempotencyKey: string,
): Promise<FlatLayGenerationView> {
  const response = await fetch("/api/flat-lay/generations", {
    method: "POST",
    headers: {
      "Idempotency-Key": idempotencyKey,
    },
    body: flatLayCreateInputToFormData(input),
  });

  const payload = (await response.json()) as {
    data?: FlatLayGenerationView;
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !payload.data) {
    throw new AppError(
      payload.error?.message ?? "Unable to start Flat Lay.",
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

export function useCreateFlatLayGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: FLAT_LAY_CREATE_MUTATION_KEY,
    mutationFn: async (input: FlatLayCreateClientInput) => {
      try {
        return await postFlatLayGeneration(input, crypto.randomUUID());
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
      invalidateLibrary(queryClient);
      invalidateUsageSummary(queryClient);
    },
  });
}
