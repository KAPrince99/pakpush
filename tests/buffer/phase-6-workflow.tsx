import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useBufferPostSheet } from "@/hooks/buffer/use-buffer-post-sheet";
import { bufferPostSheetHookWrapper } from "@/tests/imageReference/helpers/bufferHook";
import { buildPreparedContentPosts } from "@/features/buffer/lib/prepared-content";
import { createBufferChannelDraft } from "@/features/buffer/lib/buffer-channel-draft";
import { publishPreparedBufferPostsInputSchema } from "@/schemas/buffer/prepared-content.schema";
import {
  bufferChannelsState,
  bufferQueueCalls,
  bufferQueuePayloads,
  bufferQueueState,
  defaultBufferChannel,
  prepareContentDraftDeleteCalls,
  prepareContentDraftsState,
} from "@/tests/imageReference/helpers/bufferHook";

const IMAGE_A = "https://cdn.example.com/a.jpg";

const facebookChannel = {
  id: "channel-fb",
  name: "Shop FB",
  service: "facebook",
  organizationName: "Pak",
};

describe("Phase 6 prepared publish", () => {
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
    prepareContentDraftsState.drafts = [];
    prepareContentDraftDeleteCalls.length = 0;
  });

  it("builds one prepared post per selected channel", () => {
    const posts = buildPreparedContentPosts({
      selectedChannelIds: [defaultBufferChannel.id, facebookChannel.id],
      draftsByChannelId: {
        [defaultBufferChannel.id]: createBufferChannelDraft({
          imageUrls: [IMAGE_A],
          caption: "IG copy",
          mode: "now",
        }),
        [facebookChannel.id]: createBufferChannelDraft({
          imageUrls: [IMAGE_A],
          caption: "FB copy",
          mode: "schedule",
          scheduledAt: "2099-11-04T18:00",
        }),
      },
      sharedView: createBufferChannelDraft({ imageUrls: [IMAGE_A] }),
      editSeparately: true,
    });

    expect(posts).toEqual([
      {
        channelId: defaultBufferChannel.id,
        imageUrls: [IMAGE_A],
        caption: "IG copy",
        format: "post",
        mode: "now",
        scheduledAt: undefined,
      },
      {
        channelId: facebookChannel.id,
        imageUrls: [IMAGE_A],
        caption: "FB copy",
        format: "post",
        mode: "schedule",
        scheduledAt: new Date("2099-11-04T18:00").toISOString(),
      },
    ]);

    expect(publishPreparedBufferPostsInputSchema.safeParse({ posts }).success).toBe(
      true,
    );
  });

  it("includes story format and rejects more than 10 story images", () => {
    const storyPosts = buildPreparedContentPosts({
      selectedChannelIds: [defaultBufferChannel.id],
      draftsByChannelId: {
        [defaultBufferChannel.id]: createBufferChannelDraft({
          imageUrls: [IMAGE_A],
          caption: "Story copy",
          format: "story",
          mode: "now",
        }),
      },
      sharedView: createBufferChannelDraft({ imageUrls: [IMAGE_A] }),
      editSeparately: true,
    });

    expect(storyPosts[0]?.format).toBe("story");
    expect(
      publishPreparedBufferPostsInputSchema.safeParse({ posts: storyPosts })
        .success,
    ).toBe(true);

    const tooMany = Array.from({ length: 11 }, (_, index) => {
      return `https://cdn.example.com/${index}.jpg`;
    });

    expect(
      publishPreparedBufferPostsInputSchema.safeParse({
        posts: [
          {
            channelId: defaultBufferChannel.id,
            imageUrls: tooMany,
            caption: "Too many",
            format: "story",
            mode: "now",
          },
        ],
      }).success,
    ).toBe(false);
  });

  it("posts now with per-channel captions via prepared posts", async () => {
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
      result.current.setCaption("Instagram now");
    });
    act(() => {
      result.current.toggleChannel(facebookChannel.id);
    });
    act(() => {
      result.current.setCaption("Facebook now");
    });

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(bufferQueuePayloads).toEqual([
      expect.objectContaining({
        channelIds: [defaultBufferChannel.id],
        caption: "Instagram now",
        mode: "now",
      }),
      expect.objectContaining({
        channelIds: [facebookChannel.id],
        caption: "Facebook now",
        mode: "now",
      }),
    ]);
    expect(result.current.postedMessage).toBe(
      "2 posts successful",
    );
  });

  it("shows mixed outcomes with Retry after a partial failure", async () => {
    bufferQueueState.failChannelIds = [facebookChannel.id];
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toHaveLength(2);
    });

    act(() => {
      result.current.setCaption("Partial");
    });

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(result.current.postError).toBeNull();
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

  it("retries only the failed channel and leaves succeeded alone", async () => {
    bufferQueueState.failChannelIds = [facebookChannel.id];
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toHaveLength(2);
    });

    act(() => {
      result.current.setCaption("Partial");
    });

    await act(async () => {
      await result.current.onSubmit();
    });

    bufferQueueCalls.length = 0;
    bufferQueuePayloads.length = 0;
    bufferQueueState.failChannelIds = [];

    await act(async () => {
      await result.current.retryFailedChannel(facebookChannel.id);
    });

    expect(bufferQueueCalls).toEqual([facebookChannel.id]);
    expect(result.current.postedMessage).toBe(
      "2 posts successful",
    );
    expect(result.current.publishOutcomes).toBeNull();
  });

  it("posts the same images again after a full success", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toHaveLength(2);
    });

    act(() => {
      result.current.setCaption("First wave");
    });

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(result.current.postedMessage).toBe(
      "2 posts successful",
    );

    bufferQueueCalls.length = 0;
    bufferQueuePayloads.length = 0;

    act(() => {
      result.current.setCaption("Second wave");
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
        caption: "Second wave",
      }),
      expect.objectContaining({
        channelIds: [facebookChannel.id],
        caption: "Second wave",
      }),
    ]);
  });

  it("does not call Buffer when saving a draft", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toHaveLength(2);
    });

    act(() => {
      result.current.setCaption("Draft only");
    });

    await act(async () => {
      await result.current.saveDraft();
    });

    expect(bufferQueueCalls).toEqual([]);
    expect(result.current.draftSavedMessage).toBe("Draft saved.");
  });
});
