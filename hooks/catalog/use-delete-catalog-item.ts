"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CatalogItem } from "@/features/catalog/types";
import { AppError, toSafeError } from "@/lib/errors";
import { catalogKeys } from "@/lib/query/keys";

async function deleteCatalogItemRequest(id: string): Promise<{ id: string }> {
  const response = await fetch(`/api/catalog/items/${id}`, {
    method: "DELETE",
  });

  const payload = (await response.json()) as {
    data?: { id: string };
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !payload.data) {
    throw new AppError(
      payload.error?.message ?? "Unable to delete catalog item.",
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

export function useDeleteCatalogItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { id: string }) => {
      try {
        return await deleteCatalogItemRequest(input.id);
      } catch (error) {
        throw error instanceof AppError
          ? error
          : new AppError(toSafeError(error).message);
      }
    },
    onSuccess: ({ id }) => {
      queryClient.setQueryData<CatalogItem[]>(catalogKeys.list(), (current) =>
        current ? current.filter((entry) => entry.id !== id) : [],
      );
      void queryClient.invalidateQueries({ queryKey: catalogKeys.list() });
    },
  });
}
