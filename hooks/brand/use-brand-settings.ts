"use client";

import { useQuery } from "@tanstack/react-query";
import { getBrandSettingsAction } from "@/actions/brand/get-brand-settings";
import { brandKeys } from "@/lib/query/keys";

export function useBrandSettings(enabled = true) {
  return useQuery({
    queryKey: brandKeys.settings(),
    enabled,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    queryFn: async () => {
      const result = await getBrandSettingsAction();

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
  });
}
