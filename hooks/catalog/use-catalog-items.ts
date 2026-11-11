"use client";

import { useQuery } from "@tanstack/react-query";
import { listCatalogItemsAction } from "@/actions/catalog/list-catalog-items";
import { catalogKeys } from "@/lib/query/keys";

export function useCatalogItems(enabled = true) {
  return useQuery({
    queryKey: catalogKeys.list(),
    enabled,
    queryFn: async () => {
      const result = await listCatalogItemsAction();

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
  });
}
