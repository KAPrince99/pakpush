"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { applyAiKeys } from "@/lib/query/keys";
import { getApplyProfileQuery } from "@/server/queries/apply-ai/get-apply-profile";

export function useApplyProfile() {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: applyAiKeys.profile(),
    queryFn: getApplyProfileQuery,
    enabled: isLoaded && isSignedIn,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  });
}
