export type BufferPublishChannelStatus =
  | "pending"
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
  return channels.filter((channel) => channel.status === "failed");
}

export function channelAfterRetry<
  T extends {
    status: BufferPublishChannelStatus;
    bufferPostId: string | null;
    errorMessage: string | null;
  },
>(channel: T): T {
  if (channel.status !== "failed") {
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

export function operationToReuse<
  T extends { channels: readonly { status: BufferPublishChannelStatus }[] },
>(operationsNewestFirst: readonly T[]) {
  if (operationsNewestFirst.length === 0) {
    return null;
  }

  return blockingBufferPublishOperation(operationsNewestFirst) ?? operationsNewestFirst[0];
}

export function blockingBufferPublishOperation<
  T extends { channels: readonly { status: BufferPublishChannelStatus }[] },
>(operationsNewestFirst: readonly T[]) {
  return (
    operationsNewestFirst.find((operation) =>
      operation.channels.some(
        (channel) => channel.status === "pending" || channel.status === "unknown",
      ),
    ) ?? null
  );
}
