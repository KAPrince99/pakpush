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

const facebookChannel = {
  id: "channel-facebook",
  name: "Facebook",
  service: "facebook",
  organizationName: "Pak",
};

const linkedInChannel = {
  id: "channel-linkedin",
  name: "LinkedIn",
  service: "linkedin",
  organizationName: "Pak",
};

const secondInstagramChannel = {
  id: "channel-instagram-2",
  name: "pak.studios.shop",
  service: "instagram",
  organizationName: "Pak",
};

/**
 * Phase 3 Step 8 workflow checks for shipped tabbed customise.
 * Generate / Alternatives are deferred with parked AI caption (Step 5).
 */
describe("Phase 3 Step 8 workflow", () => {
  beforeEach(() => {
    bufferChannelsState.channels = [defaultBufferChannel, facebookChannel];
    bufferChannelsState.isPending = false;
    bufferChannelsState.isError = false;
    bufferQueueState.hold = false;
    bufferQueueState.failChannelIds = [];
    bufferQueueState.unknownChannelIds = [];
    bufferQueueState.throwChannelIds = [];
    bufferQueueCalls.length = 0;
    bufferQueuePayloads.length = 0;
  });

  it("selects Instagram and Facebook with independent caption drafts on customise", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toEqual([
        defaultBufferChannel.id,
        facebookChannel.id,
      ]);
    });

    act(() => {
      result.current.setCaption("Shared seed");
    });
    act(() => {
      result.current.toggleEditSeparately();
    });

    expect(result.current.editSeparately).toBe(true);
    expect(result.current.activeChannelId).toBe(defaultBufferChannel.id);
    expect(result.current.captionsByChannelId[defaultBufferChannel.id]).toBe(
      "Shared seed",
    );
    expect(result.current.captionsByChannelId[facebookChannel.id]).toBe(
      "Shared seed",
    );
  });

  it("keeps Facebook unchanged when Instagram caption is edited", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toHaveLength(2);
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

    expect(result.current.captionsByChannelId[defaultBufferChannel.id]).toBe(
      "Instagram only",
    );
    expect(result.current.captionsByChannelId[facebookChannel.id]).toBe(
      "Shared seed",
    );
  });

  it("keeps Instagram unchanged when Facebook caption is edited", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toHaveLength(2);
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
      result.current.toggleChannel(facebookChannel.id);
    });
    act(() => {
      result.current.setCaption("Facebook only");
    });

    expect(result.current.captionsByChannelId[defaultBufferChannel.id]).toBe(
      "Instagram only",
    );
    expect(result.current.captionsByChannelId[facebookChannel.id]).toBe(
      "Facebook only",
    );
  });

  it("adds LinkedIn with a new caption entry seeded from the current view", async () => {
    bufferChannelsState.channels = [
      defaultBufferChannel,
      facebookChannel,
      linkedInChannel,
    ];
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toEqual([
        defaultBufferChannel.id,
        facebookChannel.id,
        linkedInChannel.id,
      ]);
    });

    act(() => {
      result.current.toggleChannel(linkedInChannel.id);
    });

    expect(result.current.selectedIds).not.toContain(linkedInChannel.id);

    act(() => {
      result.current.setCaption("Shared seed");
    });
    act(() => {
      result.current.toggleEditSeparately();
    });
    act(() => {
      result.current.setCaption("Instagram draft");
    });
    act(() => {
      result.current.toggleChannel(linkedInChannel.id);
    });

    expect(result.current.selectedIds).toContain(linkedInChannel.id);
    expect(result.current.activeChannelId).toBe(linkedInChannel.id);
    expect(result.current.captionsByChannelId[linkedInChannel.id]).toBe(
      "Instagram draft",
    );
    expect(result.current.caption).toBe("Instagram draft");
  });

  it("excludes Facebook from publishing after it is removed", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toHaveLength(2);
    });

    act(() => {
      result.current.setCaption("Shared seed");
    });
    act(() => {
      result.current.toggleEditSeparately();
    });
    act(() => {
      result.current.setCaption("Instagram queued");
    });
    act(() => {
      result.current.toggleChannel(facebookChannel.id);
    });
    act(() => {
      result.current.setCaption("Facebook not queued");
    });
    act(() => {
      result.current.toggleChannel(facebookChannel.id);
    });

    expect(result.current.selectedIds).not.toContain(facebookChannel.id);

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(bufferQueuePayloads).toEqual([
      expect.objectContaining({
        channelIds: [defaultBufferChannel.id],
        caption: "Instagram queued",
      }),
    ]);
    expect(bufferQueueCalls).not.toContain(facebookChannel.id);
  });

  it("preserves the Facebook caption when re-added in the same session", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toContain(facebookChannel.id);
    });

    act(() => {
      result.current.setCaption("Shared seed");
    });
    act(() => {
      result.current.toggleEditSeparately();
    });
    act(() => {
      result.current.toggleChannel(facebookChannel.id);
    });
    act(() => {
      result.current.setCaption("Facebook kept");
    });
    act(() => {
      result.current.toggleChannel(facebookChannel.id);
    });

    expect(result.current.selectedIds).not.toContain(facebookChannel.id);
    expect(result.current.captionsByChannelId[facebookChannel.id]).toBe(
      "Facebook kept",
    );

    act(() => {
      result.current.toggleChannel(facebookChannel.id);
    });

    expect(result.current.selectedIds).toContain(facebookChannel.id);
    expect(result.current.activeChannelId).toBe(facebookChannel.id);
    expect(result.current.caption).toBe("Facebook kept");
  });

  it("keeps separate captions for multiple Instagram accounts", async () => {
    bufferChannelsState.channels = [
      defaultBufferChannel,
      secondInstagramChannel,
    ];
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toEqual([
        defaultBufferChannel.id,
        secondInstagramChannel.id,
      ]);
    });

    act(() => {
      result.current.setCaption("Shared seed");
    });
    act(() => {
      result.current.toggleEditSeparately();
    });
    act(() => {
      result.current.setCaption("First IG account");
    });
    act(() => {
      result.current.toggleChannel(secondInstagramChannel.id);
    });
    act(() => {
      result.current.setCaption("Second IG account");
    });

    expect(result.current.captionsByChannelId[defaultBufferChannel.id]).toBe(
      "First IG account",
    );
    expect(
      result.current.captionsByChannelId[secondInstagramChannel.id],
    ).toBe("Second IG account");
  });

  it("queues each selected channel with its own caption", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toHaveLength(2);
    });

    act(() => {
      result.current.setCaption("Shared seed");
    });
    act(() => {
      result.current.toggleEditSeparately();
    });
    act(() => {
      result.current.setCaption("Instagram caption");
    });
    act(() => {
      result.current.toggleChannel(facebookChannel.id);
    });
    act(() => {
      result.current.setCaption("Facebook caption");
    });

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(bufferQueuePayloads).toEqual([
      expect.objectContaining({
        channelIds: [defaultBufferChannel.id],
        caption: "Instagram caption",
        mode: "now",
      }),
      expect.objectContaining({
        channelIds: [facebookChannel.id],
        caption: "Facebook caption",
        mode: "now",
      }),
    ]);
    expect(result.current.postedMessage).toBe(
      "2 posts successful",
    );
  });

  it("keeps other channel results accurate when one channel fails", async () => {
    bufferQueueState.failChannelIds = [facebookChannel.id];
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toHaveLength(2);
    });

    act(() => {
      result.current.setCaption("Shared seed");
    });
    act(() => {
      result.current.toggleEditSeparately();
    });
    act(() => {
      result.current.setCaption("Instagram ok");
    });
    act(() => {
      result.current.toggleChannel(facebookChannel.id);
    });
    act(() => {
      result.current.setCaption("Facebook fail");
    });

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(bufferQueueCalls).toEqual([
      defaultBufferChannel.id,
      facebookChannel.id,
    ]);
    expect(bufferQueuePayloads).toEqual([
      expect.objectContaining({
        channelIds: [defaultBufferChannel.id],
        caption: "Instagram ok",
      }),
      expect.objectContaining({
        channelIds: [facebookChannel.id],
        caption: "Facebook fail",
      }),
    ]);
    expect(result.current.postedMessage).toBeNull();
    expect(result.current.publishOutcomes).toEqual([
      expect.objectContaining({
        channelId: defaultBufferChannel.id,
        status: "succeeded",
      }),
      expect.objectContaining({
        channelId: facebookChannel.id,
        status: "failed",
      }),
    ]);
  });
});
