import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useBufferPostSheet } from "@/hooks/buffer/use-buffer-post-sheet";
import type { PrepareContentDraft } from "@/schemas/buffer/prepare-content-draft.schema";
import {
  bufferChannelsState,
  bufferLatestPublishState,
  bufferPostSheetHookWrapper,
  defaultBufferChannel,
  prepareContentDraftDeleteCalls,
  prepareContentDraftSaveCalls,
  prepareContentDraftsState,
} from "@/tests/imageReference/helpers/bufferHook";

const IMAGE = "https://cdn.example.com/diego-look.jpg";
const CAPTION = "A red Nike jacket with sea blue jeans.";
const CONVERSATION_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const TOOL_ID = "generate-caption-1";
const DRAFT_ID = "11111111-1111-4111-8111-111111111111";

const savedDraft: PrepareContentDraft = {
  id: DRAFT_ID,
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

function savedPublish() {
  return {
    id: "publish-1",
    imageKey: "photos",
    caption: "Posted caption",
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

describe("agent caption on the post sheet", () => {
  beforeEach(() => {
    bufferChannelsState.channels = [defaultBufferChannel];
    bufferChannelsState.isPending = false;
    bufferChannelsState.isError = false;
    bufferLatestPublishState.publish = null;
    bufferLatestPublishState.isPending = false;
    bufferLatestPublishState.isError = false;
    prepareContentDraftsState.drafts = [];
    prepareContentDraftsState.isPending = false;
    prepareContentDraftsState.isError = false;
    prepareContentDraftSaveCalls.length = 0;
    prepareContentDraftDeleteCalls.length = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("hydrates the agent photo and caption without saving a draft", async () => {
    const { result } = renderHook(
      () => useBufferPostSheet([IMAGE], null, CAPTION),
      { wrapper: bufferPostSheetHookWrapper },
    );

    await waitFor(() => {
      expect(result.current.form.getValues("caption")).toBe(CAPTION);
    });
    expect(result.current.imageUrls).toEqual([IMAGE]);
    expect(result.current.activeDraftId).toBeNull();
    expect(prepareContentDraftSaveCalls).toHaveLength(0);
    expect(result.current.isDirty).toBe(true);
  });

  it("saves a draft only when the seller chooses Save draft", async () => {
    const { result } = renderHook(
      () => useBufferPostSheet([IMAGE], null, CAPTION),
      { wrapper: bufferPostSheetHookWrapper },
    );

    await waitFor(() => {
      expect(result.current.isDirty).toBe(true);
    });

    act(() => {
      expect(result.current.requestClose()).toBe("confirm");
    });

    await act(async () => {
      await result.current.saveDraft();
    });

    expect(prepareContentDraftSaveCalls).toHaveLength(1);
    expect(prepareContentDraftSaveCalls[0]).toEqual(
      expect.objectContaining({
        channels: expect.objectContaining({}),
      }),
    );
  });

  it("creates no draft when the seller discards the sheet", async () => {
    const { result } = renderHook(
      () => useBufferPostSheet([IMAGE], null, CAPTION),
      { wrapper: bufferPostSheetHookWrapper },
    );

    await waitFor(() => {
      expect(result.current.isDirty).toBe(true);
    });

    act(() => {
      expect(result.current.requestClose()).toBe("confirm");
    });

    expect(prepareContentDraftSaveCalls).toHaveLength(0);
    expect(prepareContentDraftsState.drafts).toHaveLength(0);
  });

  it("keeps the sheet ready when the seller chooses Keep editing", async () => {
    const { result } = renderHook(
      () => useBufferPostSheet([IMAGE], null, CAPTION),
      { wrapper: bufferPostSheetHookWrapper },
    );

    await waitFor(() => {
      expect(result.current.isDirty).toBe(true);
    });

    act(() => {
      expect(result.current.requestClose()).toBe("confirm");
    });
    act(() => {
      result.current.cancelDirtyClose();
    });

    expect(result.current.confirmingClose).toBe(false);
    expect(result.current.form.getValues("caption")).toBe(CAPTION);
    expect(prepareContentDraftSaveCalls).toHaveLength(0);
  });

  it("reopens a saved caption draft without marking it dirty", async () => {
    const { result } = renderHook(
      () => useBufferPostSheet([IMAGE], savedDraft),
      { wrapper: bufferPostSheetHookWrapper },
    );

    await waitFor(() => {
      expect(result.current.activeDraftId).toBe(DRAFT_ID);
    });
    expect(result.current.form.getValues("caption")).toBe("Saved linen look");
    expect(result.current.isDirty).toBe(false);
    expect(result.current.requestClose()).toBe("close");
  });

  it("updates the same saved draft after a later edit", async () => {
    const { result } = renderHook(
      () => useBufferPostSheet([IMAGE], savedDraft),
      { wrapper: bufferPostSheetHookWrapper },
    );

    await waitFor(() => {
      expect(result.current.activeDraftId).toBe(DRAFT_ID);
    });

    act(() => {
      result.current.setCaption("Edited saved look");
    });
    expect(result.current.isDirty).toBe(true);

    act(() => {
      expect(result.current.requestClose()).toBe("confirm");
    });

    await act(async () => {
      await result.current.saveDraft();
    });

    expect(prepareContentDraftSaveCalls).toHaveLength(1);
    expect(prepareContentDraftSaveCalls[0]).toEqual(
      expect.objectContaining({ id: DRAFT_ID }),
    );
    expect(result.current.activeDraftId).toBe(DRAFT_ID);
    expect(prepareContentDraftsState.drafts).toHaveLength(1);
  });

  it("keeps the last saved draft when later edits are discarded", async () => {
    prepareContentDraftsState.drafts = [
      {
        ...savedDraft,
        channels: savedDraft.channels,
      },
    ];
    const { result } = renderHook(
      () => useBufferPostSheet([IMAGE], savedDraft),
      { wrapper: bufferPostSheetHookWrapper },
    );

    await waitFor(() => {
      expect(result.current.activeDraftId).toBe(DRAFT_ID);
    });

    act(() => {
      result.current.setCaption("Throw this edit away");
    });
    act(() => {
      expect(result.current.requestClose()).toBe("confirm");
    });

    expect(prepareContentDraftSaveCalls).toHaveLength(0);
    expect(prepareContentDraftsState.drafts[0]?.channels[defaultBufferChannel.id]?.caption).toBe(
      "Saved linen look",
    );
  });

  it("remembers the saved draft on that caption after Save", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ data: { draft: savedDraft } }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(
      () =>
        useBufferPostSheet([IMAGE], null, CAPTION, {
          conversationId: CONVERSATION_ID,
          toolId: TOOL_ID,
        }),
      { wrapper: bufferPostSheetHookWrapper },
    );

    await waitFor(() => {
      expect(result.current.isDirty).toBe(true);
    });

    await act(async () => {
      await result.current.saveDraft();
    });

    const savedId = result.current.activeDraftId;
    expect(savedId).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/v1/agent/conversations/${CONVERSATION_ID}/caption-sheet?toolId=${TOOL_ID}`,
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ draftId: savedId }),
      }),
    );
  });

  it("reopens a posted caption sheet without treating it as unsaved work", async () => {
    bufferLatestPublishState.publish = savedPublish();

    const { result } = renderHook(
      () => useBufferPostSheet([IMAGE], null, CAPTION),
      { wrapper: bufferPostSheetHookWrapper },
    );

    await waitFor(() => {
      expect(result.current.savedChannelLines.length).toBeGreaterThan(0);
    });
    expect(result.current.form.getValues("caption")).toBe(CAPTION);
    expect(result.current.submitLabel).toBe("Post again");
    expect(result.current.isDirty).toBe(false);
    expect(result.current.requestClose()).toBe("close");
  });

  it("asks to save only after a later edit on a posted caption sheet", async () => {
    bufferLatestPublishState.publish = savedPublish();

    const { result } = renderHook(
      () => useBufferPostSheet([IMAGE], null, CAPTION),
      { wrapper: bufferPostSheetHookWrapper },
    );

    await waitFor(() => {
      expect(result.current.isDirty).toBe(false);
    });

    act(() => {
      result.current.setCaption("A shorter jacket caption");
    });

    expect(result.current.isDirty).toBe(true);
    expect(result.current.requestClose()).toBe("confirm");
  });

  it("clears the caption draft after a successful post", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ data: { draft: null } }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(
      () =>
        useBufferPostSheet([IMAGE], savedDraft, "", {
          conversationId: CONVERSATION_ID,
          toolId: TOOL_ID,
        }),
      { wrapper: bufferPostSheetHookWrapper },
    );

    await waitFor(() => {
      expect(result.current.selectedIds.length).toBeGreaterThan(0);
    });

    await act(async () => {
      await result.current.onSubmit();
    });

    await waitFor(() => {
      expect(result.current.postedMessage).toBeTruthy();
    });
    expect(prepareContentDraftDeleteCalls).toContain(DRAFT_ID);
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/v1/agent/conversations/${CONVERSATION_ID}/caption-sheet?toolId=${TOOL_ID}`,
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ draftId: null }),
      }),
    );
  });
});
