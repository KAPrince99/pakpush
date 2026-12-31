"use client";

import { useQuery } from "@tanstack/react-query";
import { bufferPublishImageKey } from "@/lib/buffer/image-assets";
import { bufferKeys } from "@/lib/query/keys";
import { readLatestBufferPublishQuery } from "@/server/queries/buffer/read-latest-buffer-publish";

export function useLatestBufferPublish(imageUrls: string[]) {
  const imageKey = bufferPublishImageKey(imageUrls);

  return useQuery({
    queryKey: bufferKeys.latestPublish(imageKey),
    queryFn: () => readLatestBufferPublishQuery(imageUrls),
    enabled: imageUrls.length > 0,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  });
}
