"use client";

import { useActiveGenerationCacheSync } from "@/hooks/generations/use-active-generation-cache-sync";

export function ActiveGenerationCacheSync() {
  useActiveGenerationCacheSync();
  return null;
}
