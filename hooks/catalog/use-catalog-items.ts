"use client";

import { useQuery } from "@tanstack/react-query";
import type { CatalogItem } from "@/features/catalog/types";
import { AppError, toSafeError } from "@/lib/errors";
import { catalogKeys } from "@/lib/query/keys";

async function fetchCatalogItems(): Promise<CatalogItem[]> {
  const response = await fetch("/api/catalog/items");
  const payload = (await response.json()) as {
    data?: CatalogItem[];
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !payload.data) {
    throw new AppError(
      payload.error?.message ?? "Unable to load catalog.",
      payload.error?.code === "UNAUTHORIZED" ? "UNAUTHORIZED" : "INTERNAL",
      response.status,
    );
  }

  return payload.data;
}

export function useCatalogItems(enabled = true) {
  return useQuery({
    queryKey: catalogKeys.list(),
    enabled,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    queryFn: async () => {
      try {
        return await fetchCatalogItems();
      } catch (error) {
        throw error instanceof AppError
          ? error
          : new AppError(toSafeError(error).message);
      }
    },
  });
}
