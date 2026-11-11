"use client";

import { ClerkProvider } from "@clerk/nextjs";
import { BrandDefaultsHydrator } from "@/features/brand/components/brand-defaults-hydrator";
import { QueryProvider } from "@/lib/query/provider";

type AppProvidersProps = {
  children: React.ReactNode;
};

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ClerkProvider>
      <QueryProvider>
        <BrandDefaultsHydrator />
        {children}
      </QueryProvider>
    </ClerkProvider>
  );
}
