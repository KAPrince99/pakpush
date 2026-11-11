"use client";

import { useAuth } from "@clerk/nextjs";
import { useEffect } from "react";
import { setBrandDefaultsCache } from "@/features/brand/brand-defaults-cache";
import { seedBrandDefaultsIntoOpenStudios } from "@/features/brand/seed-brand-defaults";
import { useBrandSettings } from "@/hooks/brand/use-brand-settings";

/** Keep sync Brand cache warm for studio empty-session defaults. */
export function BrandDefaultsHydrator() {
  const { isLoaded, isSignedIn } = useAuth();
  const { data, isSuccess } = useBrandSettings(isLoaded && Boolean(isSignedIn));

  useEffect(() => {
    if (!isSuccess || !data) {
      return;
    }

    setBrandDefaultsCache(data);
    seedBrandDefaultsIntoOpenStudios();
  }, [data, isSuccess]);

  return null;
}
