import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useBufferPostSheet } from "@/hooks/buffer/use-buffer-post-sheet";
import { bufferPostSheetHookWrapper } from "@/tests/imageReference/helpers/bufferHook";
import { BUFFER_CAPTION_MAX_LENGTH } from "@/lib/buffer/caption";
import { queueBufferPostInputSchema } from "@/schemas/buffer/buffer.schema";
import {
  bufferChannelsState,
  defaultBufferChannel,
  notifyBufferMocks,
} from "@/tests/imageReference/helpers/bufferHook";

const PUBLIC_IMAGE = "https://cdn.example.com/look.jpg";
const LOCAL_IMAGE = "http://localhost:3000/look.jpg";

describe("Buffer post sheet validation", () => {
  beforeEach(() => {
    bufferChannelsState.channels = [defaultBufferChannel];
    bufferChannelsState.isPending = false;
    bufferChannelsState.isError = false;
  });

  it("shows an image error and disables submit when no images remain", () => {
    const { result } = renderHook(() => useBufferPostSheet([PUBLIC_IMAGE]), { wrapper: bufferPostSheetHookWrapper });

    act(() => {
      result.current.removeImageAt(0);
    });

    expect(result.current.imageError).toBe("Add an image before publishing.");
    expect(result.current.submitDisabled).toBe(true);
  });

  it("shows a public-link image error for local preview urls", () => {
    const { result } = renderHook(() => useBufferPostSheet([LOCAL_IMAGE]), { wrapper: bufferPostSheetHookWrapper });

    expect(result.current.imageError).toBe(
      "Buffer needs a public image link. This preview only lives on your computer.",
    );
    expect(result.current.submitDisabled).toBe(true);
  });

  it("shows a channel error after the user deselects every channel", async () => {
    const { result } = renderHook(() => useBufferPostSheet([PUBLIC_IMAGE]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toContain(defaultBufferChannel.id);
    });

    act(() => {
      result.current.toggleChannel(defaultBufferChannel.id);
    });

    expect(result.current.channelError).toBe("Choose a channel.");
    expect(result.current.submitDisabled).toBe(true);
  });

  it("auto-selects a brand-new channel when the previous selection disappears", async () => {
    const { result } = renderHook(() => useBufferPostSheet([PUBLIC_IMAGE]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toContain(defaultBufferChannel.id);
    });

    act(() => {
      bufferChannelsState.channels = [
        {
          id: "channel-other",
          name: "Facebook",
          service: "facebook",
          organizationName: "Pak",
        },
      ];
      notifyBufferMocks();
    });

    await waitFor(() => {
      expect(result.current.selectedIds).toEqual(["channel-other"]);
    });

    expect(result.current.channelError).toBeUndefined();
    expect(result.current.submitDisabled).toBe(false);
  });

  it("asks the user to choose a channel when a stale selection is pruned", async () => {
    const otherChannel = {
      id: "channel-other",
      name: "Facebook",
      service: "facebook",
      organizationName: "Pak",
    };

    bufferChannelsState.channels = [defaultBufferChannel, otherChannel];
    const { result } = renderHook(() => useBufferPostSheet([PUBLIC_IMAGE]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toEqual([
        defaultBufferChannel.id,
        otherChannel.id,
      ]);
    });

    act(() => {
      result.current.toggleChannel(otherChannel.id);
    });

    expect(result.current.selectedIds).toEqual([defaultBufferChannel.id]);

    act(() => {
      bufferChannelsState.channels = [otherChannel];
      notifyBufferMocks();
    });

    await waitFor(() => {
      expect(result.current.selectedIds).toEqual([]);
    });

    expect(result.current.channelError).toBe("Choose a channel.");
    expect(result.current.submitDisabled).toBe(true);
  });

  it("allows an empty caption under the publishing schema", () => {
    const parsed = queueBufferPostInputSchema.safeParse({
      caption: "",
      channelId: defaultBufferChannel.id,
      imageUrls: [PUBLIC_IMAGE],
      mode: "now",
      scheduledAt: "",
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects a caption over the publishing max length", () => {
    const parsed = queueBufferPostInputSchema.safeParse({
      caption: "x".repeat(BUFFER_CAPTION_MAX_LENGTH + 1),
      channelId: defaultBufferChannel.id,
      imageUrls: [PUBLIC_IMAGE],
      mode: "now",
      scheduledAt: "",
    });

    expect(parsed.success).toBe(false);
  });
});
