"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postBufferPublishAgainAction } from "@/actions/buffer/post-buffer-publish-again";
import { publishBufferPostAction } from "@/actions/buffer/publish-buffer-post";
import { bufferPublishImageKey } from "@/lib/buffer/image-assets";
import { AppError } from "@/lib/errors";
import { bufferKeys } from "@/lib/query/keys";

type BufferPublishRequest = {
  caption: string;
  channelIds: string[];
  imageUrls: string[];
  mode: "queue" | "schedule";
  scheduledAt?: string;
};

function useBufferPublishMutation(
  action: (
    input: BufferPublishRequest,
  ) => ReturnType<typeof publishBufferPostAction>,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: BufferPublishRequest) => {
      const result = await action(input);

      if (!result.success) {
        throw new AppError(result.error.message);
      }

      return result.data;
    },
    onSuccess: (_data, input) => {
      void queryClient.invalidateQueries({
        queryKey: bufferKeys.latestPublish(
          bufferPublishImageKey(
            input.imageUrls,
            input.channelIds.length === 1
              ? { channelId: input.channelIds[0] }
              : undefined,
          ),
        ),
      });
      void queryClient.invalidateQueries({
        queryKey: bufferKeys.latestPublish(bufferPublishImageKey(input.imageUrls)),
      });
    },
  });
}

export function usePublishBufferPost() {
  return useBufferPublishMutation(publishBufferPostAction);
}

export function usePostBufferPublishAgain() {
  return useBufferPublishMutation(postBufferPublishAgainAction);
}
