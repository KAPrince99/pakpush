"use client";

import { useQuery } from "@tanstack/react-query";
import { bufferKeys } from "@/lib/query/keys";
import { listBufferChannelsQuery } from "@/server/queries/buffer/list-buffer-channels";

export function useBufferChannels(enabled: boolean) {
  return useQuery({
    queryKey: bufferKeys.channels(),
    queryFn: listBufferChannelsQuery,
    enabled,
  });
}
