"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setUserModelCatalog } from "@/features/models/catalog";
import { toCatalogModel } from "@/features/models/to-catalog-model";
import { AppError, toSafeError } from "@/lib/errors";
import { userModelKeys } from "@/lib/query/keys";
import type { UserModel } from "@/types/user-model";

async function deleteUserModelRequest(id: string): Promise<{ id: string }> {
  const response = await fetch(`/api/user-models/${id}`, {
    method: "DELETE",
  });

  const payload = (await response.json()) as {
    data?: { id: string };
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !payload.data) {
    throw new AppError(
      payload.error?.message ?? "Unable to delete model.",
      payload.error?.code === "UNAUTHORIZED"
        ? "UNAUTHORIZED"
        : payload.error?.code === "NOT_FOUND"
          ? "NOT_FOUND"
          : "VALIDATION",
      response.status,
    );
  }

  return payload.data;
}

export function useDeleteUserModel() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { id: string }) => {
      try {
        return await deleteUserModelRequest(input.id);
      } catch (error) {
        throw error instanceof AppError
          ? error
          : new AppError(toSafeError(error).message);
      }
    },
    onSuccess: ({ id }) => {
      queryClient.setQueryData<UserModel[]>(userModelKeys.list(), (current) => {
        const next = current ? current.filter((entry) => entry.id !== id) : [];
        setUserModelCatalog(next.map(toCatalogModel));
        return next;
      });
      void queryClient.invalidateQueries({ queryKey: userModelKeys.list() });
    },
  });
}
