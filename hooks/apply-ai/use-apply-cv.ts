"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { applyAiKeys } from "@/lib/query/keys";
import { getApplyCvQuery } from "@/server/queries/apply-ai/get-apply-cv";

export function useApplyCv(id: string) {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: applyAiKeys.cv(id),
    queryFn: () => getApplyCvQuery(id),
    enabled: isLoaded && isSignedIn && id.length > 0,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  });
}
