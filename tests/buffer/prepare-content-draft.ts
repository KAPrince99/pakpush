import { describe, expect, it } from "vitest";
import {
  createBufferChannelDraft,
  PREPARE_CONTENT_SHARED_CHANNEL_KEY,
  snapshotPrepareContentChannels,
  draftsByChannelIdFromPrepare,
  sharedViewFromPrepareChannels,
} from "@/features/buffer/lib/buffer-channel-draft";
import { prepareContentDraftPreview } from "@/features/buffer/lib/prepare-content-draft-preview";
import {
  canSavePrepareContentDraft,
  savePrepareContentDraftInputSchema,
} from "@/schemas/buffer/prepare-content-draft.schema";

describe("Prepare content draft save rules", () => {
  it("allows image-only drafts", () => {
    expect(
      canSavePrepareContentDraft({
        selectedChannelIds: ["channel-1"],
        channels: {
          "channel-1": {
            imageUrls: ["https://cdn.example.com/look.jpg"],
            caption: "",
          },
        },
      }),
    ).toBe(true);
  });

  it("allows caption-only drafts", () => {
    expect(
      canSavePrepareContentDraft({
        selectedChannelIds: [],
        channels: {
          [PREPARE_CONTENT_SHARED_CHANNEL_KEY]: {
            imageUrls: [],
            caption: "Hello",
          },
        },
      }),
    ).toBe(true);
  });

  it("rejects blank drafts", () => {
    expect(
      canSavePrepareContentDraft({
        selectedChannelIds: [],
        channels: {
          [PREPARE_CONTENT_SHARED_CHANNEL_KEY]: {
            imageUrls: [],
            caption: "   ",
          },
        },
      }),
    ).toBe(false);

    const parsed = savePrepareContentDraftInputSchema.safeParse({
      selectedChannelIds: [],
      editSeparately: false,
      channels: {
        [PREPARE_CONTENT_SHARED_CHANNEL_KEY]: createBufferChannelDraft(),
      },
    });

    expect(parsed.success).toBe(false);
  });
});

describe("Prepare content draft snapshot hydrate", () => {
  it("snapshots shared view into selected channels", () => {
    const shared = createBufferChannelDraft({
      imageUrls: ["https://cdn.example.com/a.jpg"],
      caption: "Shared caption",
    });
    const channels = snapshotPrepareContentChannels(
      {},
      ["channel-ig", "channel-fb"],
      shared,
      false,
    );

    expect(channels["channel-ig"]?.caption).toBe("Shared caption");
    expect(channels["channel-fb"]?.caption).toBe("Shared caption");
  });

  it("round-trips customise drafts", () => {
    const drafts = {
      "channel-ig": createBufferChannelDraft({ caption: "IG" }),
      "channel-fb": createBufferChannelDraft({ caption: "FB" }),
    };
    const channels = snapshotPrepareContentChannels(
      drafts,
      ["channel-ig", "channel-fb"],
      createBufferChannelDraft({ caption: "IG" }),
      true,
    );
    const restored = draftsByChannelIdFromPrepare(channels);

    expect(restored["channel-ig"]?.caption).toBe("IG");
    expect(restored["channel-fb"]?.caption).toBe("FB");
  });

  it("restores shared view when no channels selected", () => {
    const channels = {
      [PREPARE_CONTENT_SHARED_CHANNEL_KEY]: createBufferChannelDraft({
        caption: "Solo",
        imageUrls: ["https://cdn.example.com/a.jpg"],
      }),
    };

    expect(sharedViewFromPrepareChannels(channels, []).caption).toBe("Solo");
  });
});

describe("Prepare content draft preview", () => {
  it("prefers selected channel content", () => {
    const preview = prepareContentDraftPreview({
      id: "11111111-1111-4111-8111-111111111111",
      userId: "22222222-2222-4222-8222-222222222222",
      status: "draft",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-02T00:00:00.000Z",
      selectedChannelIds: ["channel-ig"],
      editSeparately: true,
      productId: null,
      channels: {
        "channel-ig": createBufferChannelDraft({
          caption: "Instagram draft",
          imageUrls: ["https://cdn.example.com/ig.jpg"],
        }),
        "channel-fb": createBufferChannelDraft({
          caption: "Facebook draft",
          imageUrls: ["https://cdn.example.com/fb.jpg"],
        }),
      },
    });

    expect(preview.caption).toBe("Instagram draft");
    expect(preview.imageUrl).toBe("https://cdn.example.com/ig.jpg");
    expect(preview.channelCount).toBe(1);
  });
});
