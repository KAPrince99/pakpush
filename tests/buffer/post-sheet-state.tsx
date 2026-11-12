import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useBufferPostSheet } from "@/hooks/buffer/use-buffer-post-sheet";
import {
  bufferPostSheetHookWrapper,
  bufferChannelsState,
  bufferLatestPublishState,
  defaultBufferChannel,
  notifyBufferMocks,
} from "@/tests/imageReference/helpers/bufferHook";

const IMAGE_A = "https://cdn.example.com/look-a.jpg";
const IMAGE_B = "https://cdn.example.com/look-b.jpg";

const secondChannel = {
  id: "channel-2",
  name: "Facebook",
  service: "facebook",
  organizationName: "Pak",
};

function savedPublish(overrides?: {
  id?: string;
  caption?: string;
  imageKey?: string;
}) {
  return {
    id: overrides?.id ?? "publish-1",
    imageKey: overrides?.imageKey ?? "photos",
    caption: overrides?.caption ?? "Saved caption",
    mode: "now" as const,
    scheduledAt: null,
    channels: [
      {
        id: "row-1",
        channelId: defaultBufferChannel.id,
        status: "succeeded" as const,
        bufferPostId: "post-1",
        errorMessage: null,
      },
    ],
  };
}

describe("Buffer post sheet draft state", () => {
  beforeEach(() => {
    bufferChannelsState.channels = [defaultBufferChannel, secondChannel];
    bufferChannelsState.isPending = false;
    bufferChannelsState.isError = false;
    bufferLatestPublishState.publish = null;
    bufferLatestPublishState.isPending = false;
    bufferLatestPublishState.isError = false;
  });

  it("keeps a caption edit after toggling channels", () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    act(() => {
      result.current.setCaption("My draft caption");
    });
    act(() => {
      result.current.toggleChannel(secondChannel.id);
    });

    expect(result.current.caption).toBe("My draft caption");
    expect(result.current.selectedIds).not.toContain(secondChannel.id);
  });

  it("does not overwrite a caption edit when latest publish arrives late", () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    act(() => {
      result.current.setCaption("Typed before hydrate");
    });

    act(() => {
      bufferLatestPublishState.publish = savedPublish({
        caption: "Saved caption",
      });
      notifyBufferMocks();
    });

    expect(result.current.caption).toBe("Typed before hydrate");
    expect(result.current.captionEdited).toBe(true);
  });

  it("hydrates caption from latest publish when the draft is pristine", () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    act(() => {
      bufferLatestPublishState.publish = savedPublish({
        caption: "Saved caption",
      });
      notifyBufferMocks();
    });

    expect(result.current.caption).toBe("Saved caption");
    expect(result.current.captionEdited).toBe(false);
  });

  it("keeps a caption edit after the image set changes to a new publish", () => {
    bufferLatestPublishState.publish = savedPublish({
      id: "publish-1",
      caption: "First saved caption",
    });

    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    expect(result.current.caption).toBe("First saved caption");

    act(() => {
      result.current.setCaption("Keep this caption");
    });
    act(() => {
      result.current.addImages([IMAGE_B]);
    });
    act(() => {
      bufferLatestPublishState.publish = savedPublish({
        id: "publish-2",
        caption: "Other image caption",
        imageKey: "other",
      });
      notifyBufferMocks();
    });

    expect(result.current.caption).toBe("Keep this caption");
    expect(result.current.imageUrls).toEqual([IMAGE_A, IMAGE_B]);
  });
});
