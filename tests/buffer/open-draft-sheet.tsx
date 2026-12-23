import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useBufferPostSheet } from "@/hooks/buffer/use-buffer-post-sheet";
import {
  bufferPostSheetHookWrapper,
  defaultBufferChannel,
} from "@/tests/imageReference/helpers/bufferHook";
import type { PrepareContentDraft } from "@/schemas/buffer/prepare-content-draft.schema";

const IMAGE = "https://cdn.example.com/draft-look.jpg";

const draft: PrepareContentDraft = {
  id: "11111111-1111-4111-8111-111111111111",
  userId: "22222222-2222-4222-8222-222222222222",
  status: "draft",
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
  selectedChannelIds: [defaultBufferChannel.id],
  editSeparately: false,
  channels: {
    [defaultBufferChannel.id]: {
      imageUrls: [IMAGE],
      caption: "Saved linen look",
      format: "post",
      music: false,
      firstComment: "",
      collaborators: "",
      mode: "now",
      scheduledAt: "",
    },
  },
  productId: null,
};

describe("opening a saved draft in the post sheet", () => {
  it("hydrates caption and images from the initial draft", () => {
    const { result } = renderHook(
      () => useBufferPostSheet([IMAGE], draft),
      { wrapper: bufferPostSheetHookWrapper },
    );

    expect(result.current.imageUrls).toEqual([IMAGE]);
    expect(result.current.form.getValues("caption")).toBe("Saved linen look");
    expect(result.current.selectedIds).toEqual([defaultBufferChannel.id]);
  });
});
