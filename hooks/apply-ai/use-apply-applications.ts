"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { applyAiKeys } from "@/lib/query/keys";
import { listApplyApplicationsQuery } from "@/server/queries/apply-ai/list-applications";

export function useApplyApplications() {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: applyAiKeys.applications(),
    queryFn: listApplyApplicationsQuery,
    enabled: isLoaded && isSignedIn,
  });
}
