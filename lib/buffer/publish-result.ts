import { BUFFER_PUBLISH_UNKNOWN_MESSAGE } from "@/lib/buffer/publish-outcome";
import type { BufferPublishChannelStatus } from "@/lib/buffer/publish-save";

export type BufferPublishResultChannel = {
  channelId: string;
  label: string;
  status: BufferPublishChannelStatus;
  errorMessage: string | null;
};

export function bufferPublishSuccessMessage(input: {
  mode: "now" | "schedule";
  channelCount: number;
}) {
  const count = Math.max(1, input.channelCount);

  if (input.mode === "schedule") {
    return count === 1
      ? "Scheduled successfully"
      : `${count} posts scheduled successfully`;
  }

  return count === 1 ? "Post successful" : `${count} posts successful`;
}

export function bufferPublishAllFailedMessage(mode: "now" | "schedule") {
  return mode === "schedule"
    ? "Scheduling not successful"
    : "Posts not successful";
}

export function bufferPublishChannelLine(input: {
  label: string;
  status: BufferPublishChannelStatus;
  errorMessage: string | null;
  mode: "now" | "schedule";
}) {
  if (input.status === "succeeded") {
    return input.mode === "schedule"
      ? `${input.label} was scheduled.`
      : `${input.label} was posted.`;
  }

  if (input.status === "failed") {
    return `${input.label} could not be posted. ${input.errorMessage ?? "Could not post that channel."}`;
  }

  if (input.status === "unknown") {
    return `${input.label}: ${BUFFER_PUBLISH_UNKNOWN_MESSAGE}`;
  }

  return `${input.label} is still sending.`;
}

export function bufferPublishResult(input: {
  mode: "now" | "schedule";
  channels: readonly {
    channelId: string;
    label: string;
    status: BufferPublishChannelStatus;
    errorMessage: string | null;
  }[];
}) {
  const channels: BufferPublishResultChannel[] = input.channels.map(
    (channel) => ({
      channelId: channel.channelId,
      label: channel.label,
      status: channel.status,
      errorMessage: channel.errorMessage,
    }),
  );
  const lines = channels.map((channel) =>
    bufferPublishChannelLine({ ...channel, mode: input.mode }),
  );
  const problem = channels.some(
    (channel) => channel.status !== "succeeded",
  );
  const succeeded = channels.filter(
    (channel) => channel.status === "succeeded",
  ).length;
  const failedChannelIds = channels
    .filter((channel) => channel.status !== "succeeded")
    .map((channel) => channel.channelId);

  // Only all-succeeded counts as success. Pending/sending must not look posted.
  if (!problem && succeeded === channels.length && channels.length > 0) {
    return {
      kind: "success" as const,
      message: bufferPublishSuccessMessage({
        mode: input.mode,
        channelCount: channels.length,
      }),
      failedChannelIds: [] as string[],
      channels,
    };
  }

  return {
    kind: "mixed" as const,
    message: lines.join(" ") || bufferPublishAllFailedMessage(input.mode),
    succeededCount: succeeded,
    failedChannelIds,
    channels,
  };
}
