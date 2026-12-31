"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CatalogItemType } from "@/features/catalog/constants";
import type { CatalogItem } from "@/features/catalog/types";
import { AppError, toSafeError } from "@/lib/errors";
import { catalogKeys } from "@/lib/query/keys";

async function patchCatalogItem(input: {
  id: string;
  name: string;
  type: CatalogItemType;
  file?: File;
}): Promise<CatalogItem> {
  const form = new FormData();
  form.set("name", input.name);
  form.set("type", input.type);
  if (input.file) {
    form.set("file", input.file);
  }

  const response = await fetch(`/api/catalog/items/${input.id}`, {
    method: "PATCH",
    body: form,
  });

  const payload = (await response.json()) as {
    data?: CatalogItem;
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !payload.data) {
    throw new AppError(
      payload.error?.message ?? "Unable to update catalog item.",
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

export function useUpdateCatalogItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      id: string;
      name: string;
      type: CatalogItemType;
      file?: File;
    }) => {
      try {
        return await patchCatalogItem(input);
      } catch (error) {
        throw error instanceof AppError
          ? error
          : new AppError(toSafeError(error).message);
      }
    },
    onSuccess: (item) => {
      queryClient.setQueryData<CatalogItem[]>(catalogKeys.list(), (current) =>
        current
          ? current.map((entry) => (entry.id === item.id ? item : entry))
          : [item],
      );
      void queryClient.invalidateQueries({ queryKey: catalogKeys.list() });
    },
  });
}
