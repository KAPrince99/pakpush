export type BufferPublishChannelStatus =
  | "pending"
  | "sending"
  | "succeeded"
  | "failed"
  | "unknown";

export function missingPublishChannel(
  selectedIds: readonly string[],
  connectedIds: readonly string[],
) {
  return selectedIds.find((id) => !connectedIds.includes(id)) ?? null;
}

export function pendingPublishChannels<
  T extends { status: BufferPublishChannelStatus },
>(channels: readonly T[]) {
  return channels.filter((channel) => channel.status === "pending");
}

export function retryablePublishChannels<
  T extends { status: BufferPublishChannelStatus },
>(channels: readonly T[]) {
  return channels.filter(
    (channel) => channel.status === "failed" || channel.status === "unknown",
  );
}

export function channelAfterRetry<
  T extends {
    status: BufferPublishChannelStatus;
    bufferPostId: string | null;
    errorMessage: string | null;
  },
>(channel: T): T {
  if (channel.status !== "failed" && channel.status !== "unknown") {
    return channel;
  }

  return {
    ...channel,
    status: "pending",
    bufferPostId: null,
    errorMessage: null,
  };
}

export function latestPublishOperation<T>(operationsNewestFirst: readonly T[]) {
  return operationsNewestFirst[0] ?? null;
}

export function canPostBufferChannelsAgain(
  channels: readonly { status: BufferPublishChannelStatus }[],
) {
  return (
    channels.length > 0 &&
    channels.every(
      (channel) => channel.status === "succeeded" || channel.status === "failed",
    )
  );
}

export function canPostBufferPublishAgain<
  T extends { channels: readonly { status: BufferPublishChannelStatus }[] },
>(operationsNewestFirst: readonly T[]) {
  const latest = latestPublishOperation(operationsNewestFirst);

  if (!latest || !canPostBufferChannelsAgain(latest.channels)) {
    return false;
  }

  return blockingBufferPublishOperation(operationsNewestFirst) == null;
}

export function operationCoversChannels<
  T extends { channels: readonly { channelId?: string }[] },
>(operation: T, channelIds: readonly string[]) {
  if (channelIds.length === 0) {
    return true;
  }

  const ids = new Set(
    operation.channels
      .map((channel) => channel.channelId)
      .filter((id): id is string => Boolean(id)),
  );
  return channelIds.every((id) => ids.has(id));
}

export function operationToReuse<
  T extends {
    channels: readonly {
      status: BufferPublishChannelStatus;
      channelId?: string;
    }[];
  },
>(
  operationsNewestFirst: readonly T[],
  channelIds?: readonly string[],
) {
  const blocking = blockingBufferPublishOperation(
    operationsNewestFirst,
    channelIds,
  );

  if (blocking) {
    return blocking;
  }

  const latest = latestPublishOperation(operationsNewestFirst);

  if (!latest || retryablePublishChannels(latest.channels).length === 0) {
    return null;
  }

  if (channelIds && !operationCoversChannels(latest, channelIds)) {
    return null;
  }

  return latest;
}

export function blockingBufferPublishOperation<
  T extends {
    channels: readonly {
      status: BufferPublishChannelStatus;
      channelId?: string;
    }[];
  },
>(
  operationsNewestFirst: readonly T[],
  channelIds?: readonly string[],
) {
  return (
    operationsNewestFirst.find((operation) =>
      operation.channels.some((channel) => {
        if (channel.status !== "pending" && channel.status !== "unknown") {
          return false;
        }

        if (!channelIds || channelIds.length === 0) {
          return true;
        }

        return (
          channel.channelId != null && channelIds.includes(channel.channelId)
        );
      }),
    ) ?? null
  );
}
