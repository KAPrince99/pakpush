"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postBufferPublishAgainAction } from "@/actions/buffer/post-buffer-publish-again";
import { publishBufferPostAction } from "@/actions/buffer/publish-buffer-post";
import { bufferPublishImageKey } from "@/lib/buffer/image-assets";
import { AppError, toSafeError } from "@/lib/errors";
import { bufferKeys } from "@/lib/query/keys";
import type { PublishPreparedBufferPostsInput } from "@/schemas/buffer/prepared-content.schema";
import type { PreparedBufferPublishResult } from "@/types/buffer-publish";

type BufferPublishRequest = {
  caption: string;
  channelIds: string[];
  imageUrls: string[];
  mode: "now" | "schedule";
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
      void queryClient.invalidateQueries({
        queryKey: bufferKeys.publishHistory(),
      });
      for (const channelId of input.channelIds) {
        void queryClient.invalidateQueries({
          queryKey: bufferKeys.publishHistory(channelId),
        });
      }
    },
  });
}

export function usePublishBufferPost() {
  return useBufferPublishMutation(publishBufferPostAction);
}

export function usePostBufferPublishAgain() {
  return useBufferPublishMutation(postBufferPublishAgainAction);
}

async function postPreparedBufferPublishes(
  input: PublishPreparedBufferPostsInput,
  idempotencyKey: string,
): Promise<PreparedBufferPublishResult> {
  const response = await fetch("/api/buffer/publishes", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(input),
  });

  const payload = (await response.json()) as {
    data?: PreparedBufferPublishResult;
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !payload.data) {
    throw new AppError(
      payload.error?.message ?? "Unable to publish that post.",
      payload.error?.code === "UNAUTHORIZED"
        ? "UNAUTHORIZED"
        : payload.error?.code === "CONFLICT"
          ? "CONFLICT"
          : "VALIDATION",
      response.status,
    );
  }

  return payload.data;
}

export function usePublishPreparedBufferPosts() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: PublishPreparedBufferPostsInput) => {
      try {
        return await postPreparedBufferPublishes(input, crypto.randomUUID());
      } catch (error) {
        throw error instanceof AppError
          ? error
          : new AppError(toSafeError(error).message);
      }
    },
    onSuccess: (_data, input) => {
      const imageUrlSets = new Map<string, string[]>();
      const channelIds = new Set<string>();
      for (const post of input.posts) {
        const key = bufferPublishImageKey(post.imageUrls);
        if (!imageUrlSets.has(key)) {
          imageUrlSets.set(key, post.imageUrls);
        }
        channelIds.add(post.channelId);
        void queryClient.invalidateQueries({
          queryKey: bufferKeys.latestPublish(
            bufferPublishImageKey(post.imageUrls, {
              channelId: post.channelId,
            }),
          ),
        });
      }
      for (const imageUrls of imageUrlSets.values()) {
        void queryClient.invalidateQueries({
          queryKey: bufferKeys.latestPublish(bufferPublishImageKey(imageUrls)),
        });
      }
      void queryClient.invalidateQueries({
        queryKey: bufferKeys.publishHistory(),
      });
      for (const channelId of channelIds) {
        void queryClient.invalidateQueries({
          queryKey: bufferKeys.publishHistory(channelId),
        });
      }
    },
  });
}
