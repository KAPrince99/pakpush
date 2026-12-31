"use client";

import { ClerkProvider, useUser } from "@clerk/nextjs";
import { useEffect, useRef } from "react";
import posthog from "posthog-js";
import { clerkLocalization } from "@/features/auth/clerk-localization";
import { BrandDefaultsHydrator } from "@/features/brand/components/brand-defaults-hydrator";
import { BufferConnectionWarmup } from "@/features/buffer/components/buffer-connection-warmup";
import { ActiveGenerationCacheSync } from "@/features/generations/components/active-generation-cache-sync";
import { QueryProvider } from "@/lib/query/provider";

type AppProvidersProps = {
  children: React.ReactNode;
};

function PostHogIdentity() {
  const { isLoaded, isSignedIn, user } = useUser();
  const identifiedUserId = useRef<string | null>(null);
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    const userId = isSignedIn ? user?.id : null;

    if (!userId) {
      if (identifiedUserId.current) {
        posthog.reset();
      }
      identifiedUserId.current = null;
      return;
    }

    if (!token || !host) {
      identifiedUserId.current = userId;
      return;
    }

    if (identifiedUserId.current && identifiedUserId.current !== userId) {
      posthog.reset();
    }

    if (identifiedUserId.current !== userId) {
      const email = user?.primaryEmailAddress?.emailAddress;
      const name = user?.fullName;

      posthog.identify(userId, {
        ...(email ? { email } : {}),
        ...(name ? { name } : {}),
      });
      identifiedUserId.current = userId;
    }
  }, [host, isLoaded, isSignedIn, token, user]);

  return null;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ClerkProvider dynamic localization={clerkLocalization}>
      <PostHogIdentity />
      <QueryProvider>
        <BrandDefaultsHydrator />
        <BufferConnectionWarmup />
        <ActiveGenerationCacheSync />
        {children}
      </QueryProvider>
    </ClerkProvider>
  );
}
