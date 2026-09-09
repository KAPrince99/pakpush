"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { applyAiKeys } from "@/lib/query/keys";
import { getApplyApplicationQuery } from "@/server/queries/apply-ai/get-application";

export function useApplyApplication(applicationId: string) {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: applyAiKeys.application(applicationId),
    queryFn: () => getApplyApplicationQuery(applicationId),
    enabled: isLoaded && isSignedIn && applicationId.length > 0,
  });
}
