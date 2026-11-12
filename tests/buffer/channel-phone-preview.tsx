import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BufferChannelPhonePreview } from "@/features/buffer/components/buffer-channel-phone-preview";
import { ChannelServicePreview } from "@/features/buffer/components/previews/channel-service-preview";
import {
  normalizeBufferPreviewService,
  resolveChannelPreviewModels,
  type ChannelPhonePreviewModel,
} from "@/features/buffer/lib/buffer-channel-preview";
import { createBufferChannelDraft } from "@/features/buffer/lib/buffer-channel-draft";
import { useBufferPostSheet } from "@/hooks/buffer/use-buffer-post-sheet";
import {
  bufferPostSheetHookWrapper,
  bufferChannelsState,
  bufferLatestPublishState,
  defaultBufferChannel,
} from "@/tests/imageReference/helpers/bufferHook";

const IMAGE = "https://cdn.example.com/look.jpg";

const twitterChannel = {
  id: "channel-twitter",
  name: "Pak Studios",
  service: "twitter",
  organizationName: "Pak",
  avatar: null,
};

function model(
  overrides: Partial<ChannelPhonePreviewModel> &
    Pick<ChannelPhonePreviewModel, "channelId" | "previewService" | "serviceLabel">,
): ChannelPhonePreviewModel {
  return {
    service: overrides.previewService,
    channelName: overrides.channelName ?? "Pak Studios",
    handle: overrides.handle ?? "pak_studios",
    avatarUrl: overrides.avatarUrl ?? null,
    caption: overrides.caption ?? "Hello world",
    imageUrls: overrides.imageUrls ?? [IMAGE],
    format: overrides.format ?? "post",
    ...overrides,
  };
}

describe("channel phone preview helpers", () => {
  it("maps twitter and x to the twitter preview service", () => {
    expect(normalizeBufferPreviewService("twitter")).toBe("twitter");
    expect(normalizeBufferPreviewService("x")).toBe("twitter");
    expect(normalizeBufferPreviewService("unknown-network")).toBe("generic");
  });

  it("builds preview models only for selected channels", () => {
    const facebook = {
      id: "channel-facebook",
      name: "Pak Facebook",
      service: "facebook",
      organizationName: "Pak",
    };
    const items = resolveChannelPreviewModels({
      channels: [defaultBufferChannel, twitterChannel, facebook],
      selectedChannelIds: [defaultBufferChannel.id, twitterChannel.id],
      draftsByChannelId: {},
      sharedView: createBufferChannelDraft({
        imageUrls: [IMAGE],
        caption: "Shared caption",
      }),
      editSeparately: false,
    });

    expect(items.map((item) => item.previewService)).toEqual([
      "instagram",
      "twitter",
    ]);
    expect(items.every((item) => item.caption === "Shared caption")).toBe(true);
  });

  it("uses per-channel captions when customising", () => {
    const items = resolveChannelPreviewModels({
      channels: [defaultBufferChannel, twitterChannel],
      selectedChannelIds: [defaultBufferChannel.id, twitterChannel.id],
      draftsByChannelId: {
        [defaultBufferChannel.id]: createBufferChannelDraft({
          imageUrls: [IMAGE],
          caption: "IG caption",
        }),
        [twitterChannel.id]: createBufferChannelDraft({
          imageUrls: [IMAGE],
          caption: "Tweet caption",
        }),
      },
      sharedView: createBufferChannelDraft({
        imageUrls: [IMAGE],
        caption: "Shared",
      }),
      editSeparately: true,
    });

    expect(items.find((item) => item.previewService === "instagram")?.caption).toBe(
      "IG caption",
    );
    expect(items.find((item) => item.previewService === "twitter")?.caption).toBe(
      "Tweet caption",
    );
  });
});

describe("ChannelServicePreview", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders Instagram and Twitter chrome for those services", () => {
    const { rerender } = render(
      <ChannelServicePreview
        model={model({
          channelId: "1",
          previewService: "instagram",
          serviceLabel: "Instagram",
        })}
      />,
    );

    expect(screen.getByText("Instagram")).toBeInTheDocument();

    rerender(
      <ChannelServicePreview
        model={model({
          channelId: "2",
          previewService: "twitter",
          serviceLabel: "Twitter",
          channelName: "Pak Studios",
        })}
      />,
    );

    expect(screen.getByText("Twitter / X")).toBeInTheDocument();
    expect(screen.queryByText("Facebook")).toBeNull();
  });

  it("renders the generic fallback for unknown services", () => {
    render(
      <ChannelServicePreview
        model={model({
          channelId: "3",
          previewService: "generic",
          serviceLabel: "Mastodon",
          service: "mastodon",
        })}
      />,
    );

    expect(screen.getAllByText("Mastodon").length).toBeGreaterThan(0);
  });
});

describe("BufferChannelPhonePreview", () => {
  afterEach(() => {
    cleanup();
  });

  it("lists only the selected channel mockups in a two-column grid and goes back", () => {
    const onBack = vi.fn();

    render(
      <BufferChannelPhonePreview
        items={[
          model({
            channelId: defaultBufferChannel.id,
            previewService: "instagram",
            serviceLabel: "Instagram",
          }),
          model({
            channelId: twitterChannel.id,
            previewService: "twitter",
            serviceLabel: "Twitter",
            channelName: "Pak Studios",
          }),
        ]}
        onBack={onBack}
      />,
    );

    const list = screen.getByLabelText("Channel post previews");
    expect(list).toBeInTheDocument();
    expect(list.className).toContain("sm:grid-cols-2");
    expect(screen.getByText("Instagram")).toBeInTheDocument();
    expect(screen.getByText("Twitter / X")).toBeInTheDocument();
    expect(screen.queryByText("Facebook")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(onBack).toHaveBeenCalledOnce();
  });
});

describe("useBufferPostSheet preview mode", () => {
  beforeEach(() => {
    bufferChannelsState.channels = [defaultBufferChannel, twitterChannel];
    bufferChannelsState.isPending = false;
    bufferChannelsState.isError = false;
    bufferLatestPublishState.publish = null;
    bufferLatestPublishState.isPending = false;
    bufferLatestPublishState.isError = false;
  });

  it("opens preview for selected channels and closes back to the editor", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE]), {
      wrapper: bufferPostSheetHookWrapper,
    });

    await waitFor(() => {
      expect(result.current.selectedIds).toEqual([
        defaultBufferChannel.id,
        twitterChannel.id,
      ]);
    });

    act(() => {
      result.current.setCaption("Preview me");
    });

    expect(result.current.canPreview).toBe(true);

    act(() => {
      result.current.openPreview();
    });

    expect(result.current.viewingPreview).toBe(true);
    expect(result.current.previewItems.map((item) => item.previewService)).toEqual([
      "instagram",
      "twitter",
    ]);
    expect(
      result.current.previewItems.every((item) => item.caption === "Preview me"),
    ).toBe(true);
    expect(
      result.current.previewItems.some((item) => item.previewService === "facebook"),
    ).toBe(false);

    act(() => {
      result.current.closePreview();
    });

    expect(result.current.viewingPreview).toBe(false);
  });

  it("does not open preview without selected channels", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE]), {
      wrapper: bufferPostSheetHookWrapper,
    });

    await waitFor(() => {
      expect(result.current.selectedIds).toEqual([
        defaultBufferChannel.id,
        twitterChannel.id,
      ]);
    });

    act(() => {
      result.current.toggleChannel(twitterChannel.id);
    });
    act(() => {
      result.current.toggleChannel(defaultBufferChannel.id);
    });

    expect(result.current.selectedIds).toEqual([]);
    expect(result.current.canPreview).toBe(false);

    act(() => {
      result.current.openPreview();
    });

    expect(result.current.viewingPreview).toBe(false);
  });
});
