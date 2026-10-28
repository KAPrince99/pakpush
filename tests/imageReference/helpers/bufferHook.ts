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
