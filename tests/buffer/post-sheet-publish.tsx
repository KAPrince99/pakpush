import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useBufferPostSheet } from "@/hooks/buffer/use-buffer-post-sheet";
import {
  bufferPostSheetHookWrapper,
  bufferChannelsState,
  bufferQueueCalls,
  bufferQueuePayloads,
  bufferQueueState,
  defaultBufferChannel,
} from "@/tests/imageReference/helpers/bufferHook";

const IMAGE_A = "https://cdn.example.com/look-a.jpg";

const twitterChannel = {
  id: "channel-twitter",
  name: "Twitter",
  service: "twitter",
  organizationName: "Pak",
};

describe("Buffer post sheet per-channel publish", () => {
  beforeEach(() => {
    bufferChannelsState.channels = [defaultBufferChannel, twitterChannel];
    bufferChannelsState.isPending = false;
    bufferChannelsState.isError = false;
    bufferQueueState.hold = false;
    bufferQueueState.failChannelIds = [];
    bufferQueueState.unknownChannelIds = [];
    bufferQueueState.throwChannelIds = [];
    bufferQueueCalls.length = 0;
    bufferQueuePayloads.length = 0;
  });

  it("fans out one publish call per selected channel with that channel's caption", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toEqual([
        defaultBufferChannel.id,
        twitterChannel.id,
      ]);
    });

    act(() => {
      result.current.setCaption("Shared seed");
    });
    act(() => {
      result.current.toggleEditSeparately();
    });
    act(() => {
      result.current.setCaption("Instagram only");
    });
    act(() => {
      result.current.toggleChannel(twitterChannel.id);
    });
    act(() => {
      result.current.setCaption("Twitter only");
    });

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(bufferQueuePayloads).toEqual([
      expect.objectContaining({
        channelIds: [defaultBufferChannel.id],
        caption: "Instagram only",
        imageUrls: [IMAGE_A],
        mode: "now",
      }),
      expect.objectContaining({
        channelIds: [twitterChannel.id],
        caption: "Twitter only",
        imageUrls: [IMAGE_A],
        mode: "now",
      }),
    ]);
    expect(result.current.postedMessage).toBe(
      "2 posts successful",
    );
  });

  it("fans out shared-mode captions one channel at a time", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toHaveLength(2);
    });

    act(() => {
      result.current.setCaption("Same everywhere");
    });

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(bufferQueuePayloads).toEqual([
      expect.objectContaining({
        channelIds: [defaultBufferChannel.id],
        caption: "Same everywhere",
      }),
      expect.objectContaining({
        channelIds: [twitterChannel.id],
        caption: "Same everywhere",
      }),
    ]);
  });

  it("continues publishing after a channel throw", async () => {
    bufferQueueState.throwChannelIds = [defaultBufferChannel.id];
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toHaveLength(2);
    });

    act(() => {
      result.current.setCaption("Keep going");
    });

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(bufferQueueCalls).toEqual([
      defaultBufferChannel.id,
      twitterChannel.id,
    ]);
    expect(result.current.postedMessage).toBeNull();
    expect(result.current.publishOutcomes).toEqual([
      expect.objectContaining({
        channelId: defaultBufferChannel.id,
        status: "failed",
      }),
      expect.objectContaining({
        channelId: twitterChannel.id,
        status: "succeeded",
      }),
    ]);
  });

  it("continues publishing after a channel returns failed", async () => {
    bufferQueueState.failChannelIds = [defaultBufferChannel.id];
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toHaveLength(2);
    });

    act(() => {
      result.current.setCaption("Partial ok");
    });

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(bufferQueueCalls).toEqual([
      defaultBufferChannel.id,
      twitterChannel.id,
    ]);
    expect(result.current.publishOutcomes).toEqual([
      expect.objectContaining({
        channelId: defaultBufferChannel.id,
        status: "failed",
      }),
      expect.objectContaining({
        channelId: twitterChannel.id,
        status: "succeeded",
      }),
    ]);
  });
});
