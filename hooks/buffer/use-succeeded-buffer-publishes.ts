"use client";

import { useQuery } from "@tanstack/react-query";
import { listSucceededBufferPublishesAction } from "@/actions/buffer/list-succeeded-buffer-publishes";
import { MEDIA_POSTS_PAGE_SIZE } from "@/features/media-posts/constants";
import { AppError } from "@/lib/errors";
import { bufferKeys } from "@/lib/query/keys";

export function useSucceededBufferPublishes(
  channelId: string | null | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: bufferKeys.publishHistory(channelId),
    enabled: enabled && Boolean(channelId),
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    queryFn: async () => {
      const result = await listSucceededBufferPublishesAction({
        channelId,
        limit: MEDIA_POSTS_PAGE_SIZE,
        offset: 0,
      });
      if (!result.success) {
        throw new AppError(result.error.message);
      }
      return result.data;
    },
  });
}
