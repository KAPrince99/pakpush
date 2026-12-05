"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { removeBufferPublishFromMediaPostsAction } from "@/actions/buffer/remove-buffer-publish-from-media-posts";
import { isCancellableScheduledPublish } from "@/lib/buffer/media-posts-delete";
import { AppError, toSafeError } from "@/lib/errors";
import { bufferKeys } from "@/lib/query/keys";
import type {
  SucceededBufferPublish,
  SucceededBufferPublishesPage,
} from "@/types/buffer-publish-history";

export type MediaPostsDeleteInput = {
  attemptId: string;
  channelId: string;
};

type MediaPostsDeleteContext = {
  previous: Array<
    readonly [readonly unknown[], SucceededBufferPublishesPage | undefined]
  >;
};

function snapshotPublishHistory(
  queryClient: ReturnType<typeof useQueryClient>,
): MediaPostsDeleteContext["previous"] {
  return queryClient.getQueriesData<SucceededBufferPublishesPage>({
    queryKey: bufferKeys.publishHistory(),
  });
}

function optimisticallyRemovePublishes(
  queryClient: ReturnType<typeof useQueryClient>,
  attemptIds: ReadonlySet<string>,
) {
  queryClient.setQueriesData<SucceededBufferPublishesPage>(
    { queryKey: bufferKeys.publishHistory() },
    (current) => {
      if (!current) {
        return current;
      }
      const items = current.items.filter(
        (item) => !attemptIds.has(item.attemptId),
      );
      const removed = current.items.length - items.length;
      if (removed === 0) {
        return current;
      }
      return {
        ...current,
        items,
        totalCount: Math.max(0, current.totalCount - removed),
      };
    },
  );
}

function restorePublishHistory(
  queryClient: ReturnType<typeof useQueryClient>,
  previous: MediaPostsDeleteContext["previous"],
) {
  for (const [queryKey, data] of previous) {
    queryClient.setQueryData(queryKey, data);
  }
}

async function cancelScheduledPublish(
  attemptId: string,
  idempotencyKey: string,
): Promise<{ attemptId: string; channelId: string }> {
  const response = await fetch(
    `/api/buffer/publish-attempts/${attemptId}/cancel`,
    {
      method: "POST",
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
    },
  );

  const payload = (await response.json()) as {
    data?: { attemptId: string; channelId: string };
    error?: { message?: string; code?: string };
  };

  if (!response.ok || !payload.data) {
    throw new AppError(
      payload.error?.message ?? "Unable to cancel that post.",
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

async function deleteOnePublish(post: SucceededBufferPublish) {
  const cancellable = isCancellableScheduledPublish({
    mode: post.mode,
    scheduledAt: post.scheduledAt,
    bufferPostId: post.bufferPostId,
  });
  const idempotencyKey = crypto.randomUUID();

  if (cancellable) {
    return cancelScheduledPublish(post.attemptId, idempotencyKey);
  }

  const result = await removeBufferPublishFromMediaPostsAction(post.attemptId);
  if (!result.success) {
    throw new AppError(result.error.message);
  }
  return result.data;
}

function useMediaPostsDeleteMutation(
  action: (
    attemptId: string,
  ) => Promise<{ attemptId: string; channelId: string }>,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: MediaPostsDeleteInput) => action(input.attemptId),
    onMutate: async (input): Promise<MediaPostsDeleteContext> => {
      await queryClient.cancelQueries({
        queryKey: bufferKeys.publishHistory(),
      });
      const previous = snapshotPublishHistory(queryClient);
      optimisticallyRemovePublishes(queryClient, new Set([input.attemptId]));
      return { previous };
    },
    onError: (_error, _input, context) => {
      if (context?.previous) {
        restorePublishHistory(queryClient, context.previous);
      }
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({
        queryKey: bufferKeys.publishHistory(),
      });
      void queryClient.invalidateQueries({
        queryKey: bufferKeys.publishHistory(input.channelId),
      });
    },
  });
}

export function useCancelScheduledBufferPublish() {
  return useMediaPostsDeleteMutation(async (attemptId) =>
    cancelScheduledPublish(attemptId, crypto.randomUUID()),
  );
}

export function useRemoveBufferPublishFromMediaPosts() {
  return useMediaPostsDeleteMutation(async (attemptId) => {
    const result = await removeBufferPublishFromMediaPostsAction(attemptId);
    if (!result.success) {
      throw new AppError(result.error.message);
    }
    return result.data;
  });
}

export function useDeleteMediaPosts() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (posts: SucceededBufferPublish[]) => {
      if (posts.length === 0) {
        return { deleted: [] as string[], failedCount: 0 };
      }

      const results = await Promise.allSettled(
        posts.map((post) => deleteOnePublish(post)),
      );

      const deleted: string[] = [];
      let failedCount = 0;
      for (let index = 0; index < results.length; index += 1) {
        const result = results[index]!;
        const post = posts[index]!;
        if (result.status === "fulfilled") {
          deleted.push(post.attemptId);
        } else {
          failedCount += 1;
        }
      }

      if (deleted.length === 0 && failedCount > 0) {
        const first = results.find((result) => result.status === "rejected");
        const reason =
          first && first.status === "rejected" ? first.reason : null;
        throw reason instanceof Error
          ? reason
          : new AppError(toSafeError(reason).message);
      }

      return { deleted, failedCount };
    },
    onMutate: async (posts): Promise<MediaPostsDeleteContext> => {
      await queryClient.cancelQueries({
        queryKey: bufferKeys.publishHistory(),
      });
      const previous = snapshotPublishHistory(queryClient);
      optimisticallyRemovePublishes(
        queryClient,
        new Set(posts.map((post) => post.attemptId)),
      );
      return { previous };
    },
    onError: (_error, _posts, context) => {
      if (context?.previous) {
        restorePublishHistory(queryClient, context.previous);
      }
    },
    onSuccess: (data, posts, context) => {
      if (data.failedCount === 0 || !context?.previous) {
        return;
      }
      // Keep successful deletes after restoring the pre-mutation snapshot.
      const deleted = new Set(data.deleted);
      restorePublishHistory(queryClient, context.previous);
      optimisticallyRemovePublishes(queryClient, deleted);
    },
    onSettled: (_data, _error, posts) => {
      void queryClient.invalidateQueries({
        queryKey: bufferKeys.publishHistory(),
      });
      const channelIds = new Set(posts.map((post) => post.channelId));
      for (const channelId of channelIds) {
        void queryClient.invalidateQueries({
          queryKey: bufferKeys.publishHistory(channelId),
        });
      }
    },
  });
}
