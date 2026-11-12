import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useBufferPostSheet } from "@/hooks/buffer/use-buffer-post-sheet";
import {
  bufferPostSheetHookWrapper,
  bufferChannelsState,
  defaultBufferChannel,
  notifyBufferMocks,
} from "@/tests/imageReference/helpers/bufferHook";

const IMAGE_A = "https://cdn.example.com/look-a.jpg";
const IMAGE_B = "https://cdn.example.com/look-b.jpg";

const twitterChannel = {
  id: "channel-twitter",
  name: "Twitter",
  service: "twitter",
  organizationName: "Pak",
};

const secondInstagramChannel = {
  id: "channel-instagram-2",
  name: "pak.studios.shop",
  service: "instagram",
  organizationName: "Pak",
};

describe("Buffer post sheet customise each channel", () => {
  beforeEach(() => {
    bufferChannelsState.channels = [defaultBufferChannel, twitterChannel];
    bufferChannelsState.isPending = false;
    bufferChannelsState.isError = false;
  });

  it("seeds the first selected channel as active when customise turns on", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toEqual([
        defaultBufferChannel.id,
        twitterChannel.id,
      ]);
    });

    act(() => {
      result.current.setCaption("Shared caption");
    });
    act(() => {
      result.current.toggleEditSeparately();
    });

    expect(result.current.editSeparately).toBe(true);
    expect(result.current.activeChannelId).toBe(defaultBufferChannel.id);
    expect(result.current.caption).toBe("Shared caption");
  });

  it("seeds every selected channel with the existing shared caption on customise", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toEqual([
        defaultBufferChannel.id,
        twitterChannel.id,
      ]);
    });

    act(() => {
      result.current.setCaption("Existing generated caption");
    });
    act(() => {
      result.current.toggleEditSeparately();
    });

    expect(result.current.captionsByChannelId[defaultBufferChannel.id]).toBe(
      "Existing generated caption",
    );
    expect(result.current.captionsByChannelId[twitterChannel.id]).toBe(
      "Existing generated caption",
    );

    act(() => {
      result.current.setCaption("Instagram only edit");
    });

    expect(result.current.captionsByChannelId[defaultBufferChannel.id]).toBe(
      "Instagram only edit",
    );
    expect(result.current.captionsByChannelId[twitterChannel.id]).toBe(
      "Existing generated caption",
    );
  });

  it("keeps independent captions and images when switching channel tabs", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toContain(twitterChannel.id);
    });

    act(() => {
      result.current.setCaption("Shared seed");
    });
    act(() => {
      result.current.toggleEditSeparately();
    });
    act(() => {
      result.current.setCaption("Instagram only");
      result.current.setFirstComment("IG comment");
      result.current.setPostMode("schedule");
    });
    act(() => {
      result.current.confirmSchedule("2099-01-01T12:00");
    });
    act(() => {
      result.current.toggleChannel(twitterChannel.id);
    });

    expect(result.current.activeChannelId).toBe(twitterChannel.id);
    expect(result.current.caption).toBe("Shared seed");
    expect(result.current.firstComment).toBe("");
    expect(result.current.mode).toBe("now");
    expect(result.current.imageUrls).toEqual([IMAGE_A]);

    act(() => {
      result.current.setCaption("Twitter only");
      result.current.addImages([IMAGE_B]);
    });
    act(() => {
      result.current.toggleChannel(defaultBufferChannel.id);
    });

    expect(result.current.activeChannelId).toBe(defaultBufferChannel.id);
    expect(result.current.caption).toBe("Instagram only");
    expect(result.current.firstComment).toBe("IG comment");
    expect(result.current.mode).toBe("schedule");
    expect(result.current.imageUrls).toEqual([IMAGE_A]);

    act(() => {
      result.current.toggleChannel(twitterChannel.id);
    });

    expect(result.current.caption).toBe("Twitter only");
    expect(result.current.imageUrls).toEqual([IMAGE_A, IMAGE_B]);
  });

  it("stores independent captionsByChannelId after editing two channels", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toContain(twitterChannel.id);
    });

    act(() => {
      result.current.setCaption("Shared seed");
    });
    act(() => {
      result.current.toggleEditSeparately();
    });
    act(() => {
      result.current.setCaption("Instagram map caption");
    });
    act(() => {
      result.current.toggleChannel(twitterChannel.id);
    });
    act(() => {
      result.current.setCaption("Twitter map caption");
    });

    expect(result.current.captionsByChannelId[defaultBufferChannel.id]).toBe(
      "Instagram map caption",
    );
    expect(result.current.captionsByChannelId[twitterChannel.id]).toBe(
      "Twitter map caption",
    );
    expect(
      result.current.captionsByChannelId[defaultBufferChannel.id],
    ).not.toBe(result.current.captionsByChannelId[twitterChannel.id]);
  });

  it("restores the shared caption on Use same post and keeps channel drafts for later", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toContain(twitterChannel.id);
    });

    act(() => {
      result.current.setCaption("this is for all");
    });
    act(() => {
      result.current.toggleEditSeparately();
    });
    act(() => {
      result.current.setCaption("this is for Instagram");
      result.current.setCollaborators("@ig");
    });
    act(() => {
      result.current.toggleChannel(twitterChannel.id);
    });
    act(() => {
      result.current.setCaption("this is for Twitter");
      result.current.setCollaborators("@tw");
    });
    act(() => {
      result.current.toggleEditSeparately();
    });

    expect(result.current.editSeparately).toBe(false);
    expect(result.current.activeChannelId).toBeNull();
    expect(result.current.caption).toBe("this is for all");

    act(() => {
      result.current.toggleEditSeparately();
    });

    expect(result.current.editSeparately).toBe(true);
    expect(result.current.activeChannelId).toBe(defaultBufferChannel.id);
    expect(result.current.caption).toBe("this is for Instagram");
    expect(result.current.collaborators).toBe("@ig");

    act(() => {
      result.current.toggleChannel(twitterChannel.id);
    });

    expect(result.current.caption).toBe("this is for Twitter");
    expect(result.current.collaborators).toBe("@tw");
  });

  it("preserves a channel caption after deselect and restores it on re-add", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toContain(twitterChannel.id);
    });

    act(() => {
      result.current.setCaption("Shared seed");
    });
    act(() => {
      result.current.toggleEditSeparately();
    });
    act(() => {
      result.current.setCaption("Instagram kept");
    });
    act(() => {
      result.current.toggleChannel(twitterChannel.id);
    });
    act(() => {
      result.current.setCaption("Twitter kept");
    });
    act(() => {
      // Active Twitter: second click deselects and flushes draft.
      result.current.toggleChannel(twitterChannel.id);
    });

    expect(result.current.selectedIds).not.toContain(twitterChannel.id);
    expect(result.current.captionsByChannelId[twitterChannel.id]).toBe(
      "Twitter kept",
    );
    expect(result.current.captionsByChannelId[defaultBufferChannel.id]).toBe(
      "Instagram kept",
    );

    act(() => {
      result.current.toggleChannel(twitterChannel.id);
    });

    expect(result.current.selectedIds).toContain(twitterChannel.id);
    expect(result.current.activeChannelId).toBe(twitterChannel.id);
    expect(result.current.caption).toBe("Twitter kept");
    expect(result.current.captionsByChannelId[twitterChannel.id]).toBe(
      "Twitter kept",
    );
  });

  it("keeps separate captions for two Instagram accounts", async () => {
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
});
