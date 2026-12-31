"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setUserModelCatalog } from "@/features/models/catalog";
import { toCatalogModel } from "@/features/models/to-catalog-model";
import { AppError, toSafeError } from "@/lib/errors";
import { userModelKeys } from "@/lib/query/keys";
import type { AddUserModelFromGenerationInput } from "@/schemas/user-models/user-model.schema";
import type { UserModel } from "@/types/user-model";

async function postUserModelFromGeneration(
  input: AddUserModelFromGenerationInput,
): Promise<UserModel> {
  const response = await fetch("/api/user-models/from-generation", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
    },
    body: JSON.stringify(input),
  });

  const payload = (await response.json()) as {
    data?: UserModel;
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !payload.data) {
    throw new AppError(
      payload.error?.message ?? "Unable to save model.",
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

export function useAddUserModelFromGeneration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: AddUserModelFromGenerationInput) => {
      try {
        return await postUserModelFromGeneration(input);
      } catch (error) {
        throw error instanceof AppError
          ? error
          : new AppError(toSafeError(error).message);
      }
    },
    onSuccess: (userModel) => {
      queryClient.setQueryData<UserModel[]>(userModelKeys.list(), (current) => {
        const existing = current ?? [];
        if (existing.some((model) => model.id === userModel.id)) {
          return existing;
        }
        return [userModel, ...existing];
      });

      const cached =
        queryClient.getQueryData<UserModel[]>(userModelKeys.list()) ?? [
          userModel,
        ];
      setUserModelCatalog(cached.map(toCatalogModel));
      void queryClient.invalidateQueries({ queryKey: userModelKeys.list() });
    },
  });
}
