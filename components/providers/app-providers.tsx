"use client";

import { ClerkProvider } from "@clerk/nextjs";
import { QueryProvider } from "@/lib/query/provider";

type AppProvidersProps = {
  children: React.ReactNode;
};

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ClerkProvider>
      <QueryProvider>{children}</QueryProvider>
    </ClerkProvider>
  );
}
