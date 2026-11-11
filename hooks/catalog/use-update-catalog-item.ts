"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateCatalogItemAction } from "@/actions/catalog/update-catalog-item";
import type { CatalogItemType } from "@/features/catalog/constants";
import type { CatalogItem } from "@/features/catalog/types";
import { catalogKeys } from "@/lib/query/keys";

export function useUpdateCatalogItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      id: string;
      name: string;
      type: CatalogItemType;
      file?: File;
    }) => {
      const result = await updateCatalogItemAction(input);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (item) => {
      queryClient.setQueryData<CatalogItem[]>(catalogKeys.list(), (current) =>
        current
          ? current.map((entry) => (entry.id === item.id ? item : entry))
          : [item],
      );
    },
  });
}
