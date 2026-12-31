"use client";

import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { bufferKeys } from "@/lib/query/keys";
import { listBufferChannelsQuery } from "@/server/queries/buffer/list-buffer-channels";

function isBufferRateLimited(error: unknown) {
  if (!error || typeof error !== "object") {
    return false;
  }

  const message =
    "message" in error && typeof error.message === "string"
      ? error.message
      : "";

  return (
    message.includes("rate limiting") ||
    message.includes("429") ||
    ("digest" in error && String(error.digest).includes("429"))
  );
}

export function useBufferChannels(enabled: boolean) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: bufferKeys.channels(),
    queryFn: () => listBufferChannelsQuery(false),
    enabled,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: (failureCount, error) => {
      if (isBufferRateLimited(error)) {
        return false;
      }

      return failureCount < 1;
    },
  });

  const refresh = useCallback(async () => {
    const data = await listBufferChannelsQuery(true);
    queryClient.setQueryData(bufferKeys.channels(), data);

    return { data, isError: false as const };
  }, [queryClient]);

  return { ...query, refresh };
}
