"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { subscriptionKeys } from "@/lib/query/keys";
import { getCurrentSubscriptionQuery } from "@/server/queries/subscriptions/get-current-subscription";

export function useSubscription() {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: subscriptionKeys.current(),
    queryFn: getCurrentSubscriptionQuery,
    enabled: isLoaded && isSignedIn,
  });
}
