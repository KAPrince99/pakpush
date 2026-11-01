import { BUFFER_PUBLISH_UNKNOWN_MESSAGE } from "@/lib/buffer/publish-outcome";
import type { BufferPublishChannelStatus } from "@/lib/buffer/publish-save";

export function bufferPublishChannelLine(input: {
  label: string;
  status: BufferPublishChannelStatus;
  errorMessage: string | null;
  mode: "queue" | "schedule";
}) {
  if (input.status === "succeeded") {
    return input.mode === "schedule"
      ? `${input.label} was scheduled.`
      : `${input.label} was queued.`;
  }

  if (input.status === "failed") {
    return `${input.label} could not be posted. ${input.errorMessage ?? "Buffer could not post that channel."}`;
  }

  if (input.status === "unknown") {
    return `${input.label}: ${BUFFER_PUBLISH_UNKNOWN_MESSAGE}`;
  }

  return `${input.label} is still sending.`;
}

export function bufferPublishResult(input: {
  mode: "queue" | "schedule";
  channels: readonly {
    label: string;
    status: BufferPublishChannelStatus;
    errorMessage: string | null;
  }[];
}) {
  const lines = input.channels.map((channel) =>
    bufferPublishChannelLine({ ...channel, mode: input.mode }),
  );
  const problem = input.channels.some(
    (channel) => channel.status === "failed" || channel.status === "unknown",
  );

  if (!problem) {
    return {
      kind: "success" as const,
      message:
        input.mode === "schedule"
          ? "Scheduled on Buffer Successfully"
          : "Queued on Buffer Successfully",
    };
  }

  return {
    kind: "mixed" as const,
    message: lines.join(" "),
  };
}
