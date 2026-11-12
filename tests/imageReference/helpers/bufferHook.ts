import { createElement, useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";

/** Wrapper for renderHook(useBufferPostSheet) — needs QueryClient for usage invalidation. */
export function bufferPostSheetHookWrapper({
  children,
}: {
  children: ReactNode;
}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return createElement(QueryClientProvider, { client }, children);
}

const bufferMockListeners = new Set<() => void>();

export function notifyBufferMocks() {
  for (const listener of bufferMockListeners) {
    listener();
  }
}

function useBufferMockRevision() {
  const [, setRevision] = useState(0);

  useEffect(() => {
    const listener = () => setRevision((revision) => revision + 1);
    bufferMockListeners.add(listener);
    return () => {
      bufferMockListeners.delete(listener);
    };
  }, []);
}

export const bufferConnectionState = {
  connected: false,
  isPending: false,
  isError: false,
};

export const bufferConnectionRefetch = vi.fn(async () => {
  notifyBufferMocks();

  return {
    isError: bufferConnectionState.isError,
    data: bufferConnectionState.isPending
      ? undefined
      : { connected: bufferConnectionState.connected },
  };
});

export function useMockBufferConnection() {
  useBufferMockRevision();

  const isPending = bufferConnectionState.isPending;
  const isError = bufferConnectionState.isError;

  return {
    data: isPending
      ? undefined
      : { connected: bufferConnectionState.connected },
    isPending,
    isLoading: isPending,
    isError,
    isSuccess: !isPending && !isError,
    refetch: bufferConnectionRefetch,
  };
}

export const defaultBufferChannel = {
  id: "channel-1",
  name: "Instagram",
  service: "instagram",
  organizationName: "Pak",
};

export const bufferChannelsState = {
  channels: [defaultBufferChannel],
  isPending: false,
  isError: false,
};

export const bufferChannelsRefetch = vi.fn(async () => {
  notifyBufferMocks();

  return {
    isError: bufferChannelsState.isError,
    data: bufferChannelsState.isPending ? undefined : bufferChannelsState.channels,
  };
});

export const bufferQueueState = {
  hold: false,
  failChannelIds: [] as string[],
  unknownChannelIds: [] as string[],
  throwChannelIds: [] as string[],
};

export const bufferQueueCalls: string[] = [];

export type BufferQueueCall = {
  channelIds: string[];
  caption: string;
  imageUrls: string[];
  mode: "now" | "schedule";
  scheduledAt?: string;
};

export const bufferQueuePayloads: BufferQueueCall[] = [];

let releaseHeldQueue: (() => void) | null = null;

export function releaseBufferQueue() {
  releaseHeldQueue?.();
  releaseHeldQueue = null;
}

function mockPublishResult(channelIds: string[]) {
  return {
    id: "operation-1",
    imageKey: "photos",
    reused: false,
    channels: channelIds.map((channelId) => {
      const failed = bufferQueueState.failChannelIds.includes(channelId);
      const unknown = bufferQueueState.unknownChannelIds.includes(channelId);
      const status = unknown ? "unknown" : failed ? "failed" : "succeeded";

      return {
        id: channelId,
        channelId,
        status: status as "unknown" | "failed" | "succeeded",
        bufferPostId: status === "succeeded" ? "post-1" : null,
        errorMessage: failed ? "Buffer could not post that." : null,
      };
    }),
  };
}

function recordQueueCall(input: {
  channelIds?: string[];
  channelId?: string;
  caption?: string;
  imageUrls?: string[];
  mode?: "now" | "schedule";
  scheduledAt?: string;
}) {
  const channelIds = input.channelIds ?? (input.channelId ? [input.channelId] : []);
  bufferQueueCalls.push(...channelIds);
  bufferQueuePayloads.push({
    channelIds,
    caption: input.caption ?? "",
    imageUrls: input.imageUrls ?? [],
    mode: input.mode ?? "now",
    scheduledAt: input.scheduledAt,
  });
  return channelIds;
}

export const bufferLatestPublishState: {
  publish: {
    id: string;
    imageKey: string;
    caption: string;
    mode: "now" | "schedule";
    scheduledAt: string | null;
    channels: {
      id: string;
      channelId: string;
      status: "pending" | "succeeded" | "failed" | "unknown";
      bufferPostId: string | null;
      errorMessage: string | null;
    }[];
  } | null;
  isPending: boolean;
  isError: boolean;
} = {
  publish: null,
  isPending: false,
  isError: false,
};

export function useMockLatestBufferPublish() {
  useBufferMockRevision();

  return {
    data: bufferLatestPublishState.isPending ? undefined : bufferLatestPublishState.publish,
    isPending: bufferLatestPublishState.isPending,
    isError: bufferLatestPublishState.isError,
  };
}

export const bufferPostAgainCalls: string[] = [];

export function useMockPostBufferPublishAgain() {
  return {
    mutateAsync: (input: { channelIds?: string[]; channelId?: string }) => {
      const channelIds = input.channelIds ?? (input.channelId ? [input.channelId] : []);
      bufferPostAgainCalls.push(...channelIds);
      return Promise.resolve(mockPublishResult(channelIds));
    },
    isPending: false,
    data: undefined,
  };
}

export function useMockQueueBufferPost() {
  return {
    mutateAsync: (input: {
      channelIds?: string[];
      channelId?: string;
      caption?: string;
      imageUrls?: string[];
      mode?: "now" | "schedule";
      scheduledAt?: string;
    }) => {
      const channelIds = recordQueueCall(input);

      if (
        channelIds.some((channelId) =>
          bufferQueueState.throwChannelIds.includes(channelId),
        )
      ) {
        return Promise.reject(new Error("Buffer could not post that."));
      }

      if (!bufferQueueState.hold) {
        return Promise.resolve(mockPublishResult(channelIds));
      }

      return new Promise<ReturnType<typeof mockPublishResult>>((resolve) => {
        releaseHeldQueue = () => resolve(mockPublishResult(channelIds));
      });
    },
    isPending: false,
    data: undefined,
  };
}

export function useMockPublishPreparedBufferPosts() {
  return {
    mutateAsync: async (input: {
      posts: {
        channelId: string;
        caption: string;
        imageUrls: string[];
        format?: "post" | "story";
        mode: "now" | "schedule";
        scheduledAt?: string;
      }[];
    }) => {
      const channels: ReturnType<typeof mockPublishResult>["channels"] = [];
      let mode: "now" | "schedule" = "now";

      for (const post of input.posts) {
        if (post.mode === "schedule") {
          mode = "schedule";
        }

        const channelIds = recordQueueCall({
          channelIds: [post.channelId],
          caption: post.caption,
          imageUrls: post.imageUrls,
          mode: post.mode,
          scheduledAt: post.scheduledAt,
        });

        if (bufferQueueState.hold) {
          await new Promise<void>((resolve) => {
            releaseHeldQueue = () => resolve();
          });
        }

        if (
          channelIds.some((channelId) =>
            bufferQueueState.throwChannelIds.includes(channelId),
          )
        ) {
          channels.push({
            id: post.channelId,
            channelId: post.channelId,
            status: "failed",
            bufferPostId: null,
            errorMessage: "Buffer could not post that.",
          });
          continue;
        }

        channels.push(...mockPublishResult(channelIds).channels);
      }

      return { mode, channels };
    },
    isPending: false,
    data: undefined,
  };
}

export function useMockBufferChannels() {
  useBufferMockRevision();

  const isPending = bufferChannelsState.isPending;
  const isError = bufferChannelsState.isError;

  return {
    data: isPending ? undefined : bufferChannelsState.channels,
    isPending,
    isLoading: isPending,
    isError,
    isSuccess: !isPending && !isError,
    error: null,
    refetch: bufferChannelsRefetch,
    refresh: bufferChannelsRefetch,
  };
}

export type MockPrepareContentDraft = {
  id: string;
  userId: string;
  status: "draft";
  createdAt: string;
  updatedAt: string;
  selectedChannelIds: string[];
  editSeparately: boolean;
  channels: Record<
    string,
    {
      imageUrls: string[];
      caption: string;
      format: "post" | "story";
      music: boolean;
      firstComment: string;
      collaborators: string;
      mode: "now" | "schedule";
      scheduledAt: string;
    }
  >;
  productId: string | null;
};

export const prepareContentDraftsState: {
  drafts: MockPrepareContentDraft[];
  isPending: boolean;
  isError: boolean;
} = {
  drafts: [],
  isPending: false,
  isError: false,
};

export const prepareContentDraftSaveCalls: unknown[] = [];
export const prepareContentDraftDeleteCalls: string[] = [];

let prepareContentDraftSeq = 1;

export function useMockPrepareContentDrafts(enabled = true) {
  useBufferMockRevision();

  const pending = enabled && prepareContentDraftsState.isPending;
  const data =
    !enabled || pending ? undefined : prepareContentDraftsState.drafts;

  return {
    data,
    isPending: pending || data === undefined,
    isLoading: pending,
    isFetching: pending,
    isError: enabled && prepareContentDraftsState.isError,
  };
}

export function useMockSavePrepareContentDraft() {
  return {
    mutateAsync: async (input: {
      id?: string;
      selectedChannelIds: string[];
      editSeparately: boolean;
      channels: MockPrepareContentDraft["channels"];
      productId?: string | null;
    }) => {
      prepareContentDraftSaveCalls.push(input);
      const now = new Date().toISOString();
      const saved: MockPrepareContentDraft = {
        id: input.id ?? `draft-${prepareContentDraftSeq++}`,
        userId: "user-1",
        status: "draft",
        createdAt: now,
        updatedAt: now,
        selectedChannelIds: input.selectedChannelIds,
        editSeparately: input.editSeparately,
        channels: input.channels,
        productId: input.productId ?? null,
      };

      const existingIndex = prepareContentDraftsState.drafts.findIndex(
        (draft) => draft.id === saved.id,
      );
      if (existingIndex >= 0) {
        prepareContentDraftsState.drafts[existingIndex] = saved;
      } else {
        prepareContentDraftsState.drafts = [saved, ...prepareContentDraftsState.drafts];
      }

      notifyBufferMocks();
      return saved;
    },
    isPending: false,
  };
}

export function useMockDeletePrepareContentDraft() {
  return {
    mutateAsync: async (draftId: string) => {
      prepareContentDraftDeleteCalls.push(draftId);
      prepareContentDraftsState.drafts = prepareContentDraftsState.drafts.filter(
        (draft) => draft.id !== draftId,
      );
      notifyBufferMocks();
      return { id: draftId };
    },
    isPending: false,
  };
}
