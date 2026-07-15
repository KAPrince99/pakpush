"use client";

import { useEffect } from "react";
import { setUserModelCatalog } from "@/features/models/catalog";
import { toCatalogModel } from "@/features/models/to-catalog-model";
import { useUserModels } from "@/hooks/user-models/use-user-models";

/** Keeps the client-side model catalog in sync with saved user presets. */
export function useSyncUserModelCatalog() {
  const { data } = useUserModels();

  useEffect(() => {
    setUserModelCatalog((data ?? []).map(toCatalogModel));
  }, [data]);
}
