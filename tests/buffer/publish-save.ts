import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors/app-error";
import { bufferPublishChannelOutcome } from "@/lib/buffer/publish-outcome";
import { BUFFER_PUBLISH_UNKNOWN_MESSAGE } from "@/lib/buffer/publish-outcome";
import { bufferPublishResult } from "@/lib/buffer/publish-result";
import {
  blockingBufferPublishOperation,
  missingPublishChannel,
  channelAfterRetry,
  canPostBufferChannelsAgain,
  canPostBufferPublishAgain,
  latestPublishOperation,
  operationToReuse,
  pendingPublishChannels,
  retryablePublishChannels,
} from "@/lib/buffer/publish-save";

describe("Buffer publish save", () => {
  it("refuses a channel that is not connected", () => {
    expect(missingPublishChannel(["instagram", "twitter"], ["instagram"])).toBe(
      "twitter",
    );
    expect(missingPublishChannel(["instagram"], ["instagram", "twitter"])).toBeNull();
  });

  it("keeps the click when a channel is still unknown", () => {
    const older = {
      id: "older",
      channels: [{ status: "succeeded" as const }],
    };
    const newer = {
      id: "newer",
      channels: [
        { status: "succeeded" as const },
        { status: "unknown" as const },
      ],
    };

    expect(blockingBufferPublishOperation([newer, older])?.id).toBe("newer");
  });

  it("reuses the click and clears only the failed channel", () => {
    const operation = {
      id: "click-1",
      channels: [
        {
          id: "ok",
          status: "succeeded" as const,
          bufferPostId: "post-1",
          errorMessage: null,
        },
        {
          id: "nope",
          status: "failed" as const,
          bufferPostId: null,
          errorMessage: "Buffer refused that post.",
        },
        {
          id: "unsure",
          status: "unknown" as const,
          bufferPostId: null,
          errorMessage: "Check Buffer before trying again.",
        },
      ],
    };

    expect(operationToReuse([operation])?.id).toBe("click-1");
    expect(operation.channels.map(channelAfterRetry)).toEqual([
      operation.channels[0],
      {
        id: "nope",
        status: "pending",
        bufferPostId: null,
        errorMessage: null,
      },
      {
        id: "unsure",
        status: "pending",
        bufferPostId: null,
        errorMessage: null,
      },
    ]);
  });

  it("does not reuse a fully succeeded click", () => {
    expect(
      operationToReuse([
        {
          id: "done",
          channels: [
            { status: "succeeded" as const },
            { status: "succeeded" as const },
          ],
        },
      ]),
    ).toBeNull();
  });

  it("reuses the latest click when it only needs a failed-channel retry", () => {
    expect(
      operationToReuse([
        {
          id: "retry",
          channels: [
            { status: "succeeded" as const },
            { status: "failed" as const },
          ],
        },
      ])?.id,
    ).toBe("retry");
  });

  it("does not reuse a publish for a different channel", () => {
    const instagramFailed = {
      id: "ig-fail",
      channels: [
        {
          channelId: "channel-instagram",
          status: "failed" as const,
        },
      ],
    };

    expect(
      operationToReuse([instagramFailed], ["channel-twitter"]),
    ).toBeNull();
    expect(
      operationToReuse([instagramFailed], ["channel-instagram"])?.id,
    ).toBe("ig-fail");
  });

  it("does not block a new channel on another channel's pending publish", () => {
    const pendingInstagram = {
      id: "ig-pending",
      channels: [
        {
          channelId: "channel-instagram",
          status: "pending" as const,
        },
      ],
    };

    expect(
      blockingBufferPublishOperation([pendingInstagram], ["channel-twitter"]),
    ).toBeNull();
    expect(
      blockingBufferPublishOperation([pendingInstagram], ["channel-instagram"])
        ?.id,
    ).toBe("ig-pending");
  });

  it("returns the newest click for these photos", () => {
    expect(latestPublishOperation([])).toBeNull();
    expect(
      latestPublishOperation([
        { id: "newer" },
        { id: "older" },
      ])?.id,
    ).toBe("newer");
  });

  it("allows another post only when every channel is succeeded or failed", () => {
    const settled = {
      id: "settled",
      channels: [
        { status: "succeeded" as const },
        { status: "failed" as const },
      ],
    };
    const unknown = {
      id: "unknown",
      channels: [
        { status: "succeeded" as const },
        { status: "unknown" as const },
      ],
    };
    const pending = {
      id: "pending",
      channels: [{ status: "pending" as const }],
    };

    expect(canPostBufferChannelsAgain(settled.channels)).toBe(true);
    expect(canPostBufferChannelsAgain(unknown.channels)).toBe(false);
    expect(canPostBufferChannelsAgain([])).toBe(false);
    expect(canPostBufferPublishAgain([settled])).toBe(true);
    expect(canPostBufferPublishAgain([unknown])).toBe(false);
    expect(canPostBufferPublishAgain([pending])).toBe(false);
    expect(canPostBufferPublishAgain([settled, unknown])).toBe(false);
    expect(canPostBufferPublishAgain([])).toBe(false);
  });

  it("lets failed and unknown channels be sent again", () => {
    expect(
      retryablePublishChannels([
        { id: "a", status: "failed" as const },
        { id: "b", status: "succeeded" as const },
        { id: "c", status: "unknown" as const },
        { id: "d", status: "pending" as const },
      ]).map((channel) => channel.id),
    ).toEqual(["a", "c"]);
  });

  it("sends only channels that are still pending", () => {
    expect(
      pendingPublishChannels([
        { id: "a", status: "pending" as const },
        { id: "b", status: "succeeded" as const },
        { id: "c", status: "failed" as const },
        { id: "d", status: "unknown" as const },
      ]).map((channel) => channel.id),
    ).toEqual(["a"]);
  });

  it("tells the user to check Buffer when a channel is unknown", () => {
    const result = bufferPublishResult({
      mode: "now",
      channels: [
        {
          channelId: "ig",
          label: "Instagram",
          status: "succeeded",
          errorMessage: null,
        },
        {
          channelId: "tw",
          label: "Twitter (x)",
          status: "unknown",
          errorMessage: null,
        },
      ],
    });

    expect(result.kind).toBe("mixed");
    expect(result.message).toBe(
      `Instagram was posted. Twitter (x): ${BUFFER_PUBLISH_UNKNOWN_MESSAGE}`,
    );
    expect(result.failedChannelIds).toEqual(["tw"]);
    expect(result.message).not.toContain("Twitter (x) was posted");
  });

  it("names every channel when one could not be posted", () => {
    expect(
      bufferPublishResult({
        mode: "now",
        channels: [
          {
            channelId: "ig",
            label: "Instagram",
            status: "failed",
            errorMessage: "Buffer could not post that.",
          },
          {
            channelId: "tw",
            label: "Twitter (x)",
            status: "succeeded",
            errorMessage: null,
          },
        ],
      }).message,
    ).toBe(
      "Instagram could not be posted. Buffer could not post that. Twitter (x) was posted.",
    );
  });

  it("maps known AppErrors to failed and unexpected errors to unknown", () => {
    expect(
      bufferPublishChannelOutcome(
        new AppError("Invalid post: Instagram posts require a type.", "VALIDATION", 400),
      ),
    ).toEqual({
      status: "failed",
      errorMessage: "Invalid post: Instagram posts require a type.",
    });
    expect(
      bufferPublishChannelOutcome(
        new AppError("Buffer could not post that.", "INTERNAL", 500),
      ),
    ).toEqual({
      status: "failed",
      errorMessage: "Buffer could not post that.",
    });
    expect(bufferPublishChannelOutcome(new Error("boom"))).toEqual({
      status: "unknown",
      errorMessage: BUFFER_PUBLISH_UNKNOWN_MESSAGE.slice(0, 200),
    });
  });

  it("starts another click when every channel is finished", () => {
    expect(
      blockingBufferPublishOperation([
        {
          id: "done",
          channels: [{ status: "succeeded" as const }, { status: "failed" as const }],
        },
      ]),
    ).toBeNull();
  });
});