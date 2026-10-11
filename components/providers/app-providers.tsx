"use client";

import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "@/features/theme/theme-provider";
import { QueryProvider } from "@/lib/query/provider";

type AppProvidersProps = {
  children: React.ReactNode;
};

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ClerkProvider>
      <ThemeProvider>
        <QueryProvider>{children}</QueryProvider>
      </ThemeProvider>
    </ClerkProvider>
  );
}
