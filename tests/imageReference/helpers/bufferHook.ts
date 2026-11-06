import { useEffect, useState } from "react";
import { vi } from "vitest";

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

  return {
    data: bufferConnectionState.isPending
      ? undefined
      : { connected: bufferConnectionState.connected },
    isPending: bufferConnectionState.isPending,
    isError: bufferConnectionState.isError,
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
  mode: "queue" | "schedule";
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
        errorMessage: failed ? "Buffer could not queue that post." : null,
      };
    }),
  };
}

function recordQueueCall(input: {
  channelIds?: string[];
  channelId?: string;
  caption?: string;
  imageUrls?: string[];
  mode?: "queue" | "schedule";
  scheduledAt?: string;
}) {
  const channelIds = input.channelIds ?? (input.channelId ? [input.channelId] : []);
  bufferQueueCalls.push(...channelIds);
  bufferQueuePayloads.push({
    channelIds,
    caption: input.caption ?? "",
    imageUrls: input.imageUrls ?? [],
    mode: input.mode ?? "queue",
    scheduledAt: input.scheduledAt,
  });
  return channelIds;
}

export const bufferLatestPublishState: {
  publish: {
    id: string;
    imageKey: string;
    caption: string;
    mode: "queue" | "schedule";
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
      mode?: "queue" | "schedule";
      scheduledAt?: string;
    }) => {
      const channelIds = recordQueueCall(input);

      if (
        channelIds.some((channelId) =>
          bufferQueueState.throwChannelIds.includes(channelId),
        )
      ) {
        return Promise.reject(new Error("Buffer could not queue that post."));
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

export function useMockBufferChannels() {
  useBufferMockRevision();

  return {
    data: bufferChannelsState.isPending ? undefined : bufferChannelsState.channels,
    isPending: bufferChannelsState.isPending,
    isError: bufferChannelsState.isError,
    error: null,
    refetch: bufferChannelsRefetch,
  };
}
