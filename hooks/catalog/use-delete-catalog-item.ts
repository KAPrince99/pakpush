"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteCatalogItemAction } from "@/actions/catalog/delete-catalog-item";
import type { CatalogItem } from "@/features/catalog/types";
import { catalogKeys } from "@/lib/query/keys";

export function useDeleteCatalogItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { id: string }) => {
      const result = await deleteCatalogItemAction(input);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: ({ id }) => {
      queryClient.setQueryData<CatalogItem[]>(catalogKeys.list(), (current) =>
        current ? current.filter((entry) => entry.id !== id) : [],
      );
    },
  });
}
