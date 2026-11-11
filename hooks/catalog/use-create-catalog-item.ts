"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createCatalogItemAction } from "@/actions/catalog/create-catalog-item";
import type { CatalogItemType } from "@/features/catalog/constants";
import type { CatalogItem } from "@/features/catalog/types";
import { catalogKeys } from "@/lib/query/keys";

export function useCreateCatalogItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      name: string;
      type: CatalogItemType;
      file: File;
    }) => {
      const result = await createCatalogItemAction(input);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (item) => {
      queryClient.setQueryData<CatalogItem[]>(catalogKeys.list(), (current) =>
        current ? [item, ...current] : [item],
      );
    },
  });
}
