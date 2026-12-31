"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { bufferKeys } from "@/lib/query/keys";
import { getBufferConnectionStatus } from "@/server/queries/buffer/get-buffer-connection-status";

export function useBufferConnection() {
  const { isLoaded, isSignedIn } = useAuth();

  return useQuery({
    queryKey: bufferKeys.connection(),
    queryFn: getBufferConnectionStatus,
    enabled: isLoaded && Boolean(isSignedIn),
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  });
}
