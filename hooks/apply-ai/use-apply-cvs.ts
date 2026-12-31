"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { applyAiKeys } from "@/lib/query/keys";
import { listApplyCvsQuery } from "@/server/queries/apply-ai/list-apply-cvs";

export function useApplyCvs() {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: applyAiKeys.cvs(),
    queryFn: listApplyCvsQuery,
    enabled: isLoaded && isSignedIn,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  });
}
