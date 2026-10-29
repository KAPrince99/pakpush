export type StoredBufferPostAttempt = {
  bufferPostId: string | null;
  dueAt: string | null;
};

export type BufferQueueResolution =
  | { type: "replay"; id: string; dueAt: string | null }
  | { type: "pending" }
  | { type: "reject-channel" }
  | { type: "create" };

export function resolveBufferQueue(input: {
  channelId: string;
  channelIds: readonly string[];
  existing: StoredBufferPostAttempt | null;
}): BufferQueueResolution {
  if (input.existing?.bufferPostId) {
    return {
      type: "replay",
      id: input.existing.bufferPostId,
      dueAt: input.existing.dueAt,
    };
  }

  if (input.existing) {
    return { type: "pending" };
  }

  if (!input.channelIds.includes(input.channelId)) {
    return { type: "reject-channel" };
  }

  return { type: "create" };
}
