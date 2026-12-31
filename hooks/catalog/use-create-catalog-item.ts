"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CatalogItemType } from "@/features/catalog/constants";
import type { CatalogItem } from "@/features/catalog/types";
import { AppError, toSafeError } from "@/lib/errors";
import { catalogKeys } from "@/lib/query/keys";

async function postCatalogItem(input: {
  name: string;
  type: CatalogItemType;
  file: File;
}): Promise<CatalogItem> {
  const form = new FormData();
  form.set("name", input.name);
  form.set("type", input.type);
  form.set("file", input.file);

  const response = await fetch("/api/catalog/items", {
    method: "POST",
    headers: {
      "Idempotency-Key": crypto.randomUUID(),
    },
    body: form,
  });

  const payload = (await response.json()) as {
    data?: CatalogItem;
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !payload.data) {
    throw new AppError(
      payload.error?.message ?? "Unable to add catalog item.",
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

export function useCreateCatalogItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      name: string;
      type: CatalogItemType;
      file: File;
    }) => {
      try {
        return await postCatalogItem(input);
      } catch (error) {
        throw error instanceof AppError
          ? error
          : new AppError(toSafeError(error).message);
      }
    },
    onSuccess: (item) => {
      queryClient.setQueryData<CatalogItem[]>(catalogKeys.list(), (current) =>
        current ? [item, ...current] : [item],
      );
      void queryClient.invalidateQueries({ queryKey: catalogKeys.list() });
    },
  });
}
