"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { upsertBrandSettingsAction } from "@/actions/brand/upsert-brand-settings";
import { setBrandDefaultsCache } from "@/features/brand/brand-defaults-cache";
import type { BrandSettings } from "@/features/brand/types";
import { brandKeys } from "@/lib/query/keys";

export function useUpsertBrandSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      backgroundPreset: BrandSettings["backgroundPreset"];
      onModelBackgroundSceneId: BrandSettings["onModelBackgroundSceneId"];
      modelId: BrandSettings["modelId"];
    }) => {
      const result = await upsertBrandSettingsAction(input);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      return result.data;
    },
    onSuccess: (data) => {
      setBrandDefaultsCache(data);
      queryClient.setQueryData(brandKeys.settings(), data);
      void queryClient.invalidateQueries({ queryKey: brandKeys.settings() });
    },
  });
}
