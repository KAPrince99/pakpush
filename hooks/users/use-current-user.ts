"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { userKeys } from "@/lib/query/keys";
import { getCurrentUserQuery } from "@/server/queries/users/get-current-user";

export function useCurrentUser() {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: userKeys.current(),
    queryFn: getCurrentUserQuery,
    enabled: isLoaded && isSignedIn,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  });
}
