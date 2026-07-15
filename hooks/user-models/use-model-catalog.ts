"use client";

import { useMemo } from "react";
import { MODEL_CATALOG } from "@/features/models/catalog";
import { toCatalogModel } from "@/features/models/to-catalog-model";
import { useUserModels } from "@/hooks/user-models/use-user-models";
import { useSyncUserModelCatalog } from "@/hooks/user-models/use-sync-user-model-catalog";

export function useModelCatalog() {
  useSyncUserModelCatalog();
  const { data = [], isLoading, isError } = useUserModels();

  const models = useMemo(
    () => [...MODEL_CATALOG, ...data.map(toCatalogModel)],
    [data],
  );

  return { models, isLoading, isError };
}
