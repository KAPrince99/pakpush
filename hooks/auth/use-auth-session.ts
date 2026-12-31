"use client";

import { useQuery } from "@tanstack/react-query";
import { authKeys } from "@/lib/query/keys";
import { getAuthSessionQuery } from "@/server/queries/auth/get-auth-session";

export function useAuthSession() {
  return useQuery({
    queryKey: authKeys.session(),
    queryFn: getAuthSessionQuery,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  });
}
