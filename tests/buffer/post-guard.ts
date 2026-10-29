import { describe, expect, it } from "vitest";
import { resolveBufferQueue } from "@/lib/buffer/post-guard";

describe("Buffer queue guard", () => {
  it("rejects a channel that is not on the signed-in account", () => {
    expect(
      resolveBufferQueue({
        channelId: "channel-other",
        channelIds: ["channel-1"],
        existing: null,
      }),
    ).toEqual({ type: "reject-channel" });
  });

  it("returns the saved post when the same attempt is sent again", () => {
    expect(
      resolveBufferQueue({
        channelId: "channel-1",
        channelIds: ["channel-1"],
        existing: { bufferPostId: "post-1", dueAt: "2026-10-29T12:00:00.000Z" },
      }),
    ).toEqual({
      type: "replay",
      id: "post-1",
      dueAt: "2026-10-29T12:00:00.000Z",
    });
  });

  it("does not start a second post while that attempt is still pending", () => {
    expect(
      resolveBufferQueue({
        channelId: "channel-1",
        channelIds: ["channel-1"],
        existing: { bufferPostId: null, dueAt: null },
      }),
    ).toEqual({ type: "pending" });
  });

  it("starts a post when the channel belongs to the account and the attempt is new", () => {
    expect(
      resolveBufferQueue({
        channelId: "channel-1",
        channelIds: ["channel-1"],
        existing: null,
      }),
    ).toEqual({ type: "create" });
  });
});
