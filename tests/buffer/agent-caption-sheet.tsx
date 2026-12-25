import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useBufferPostSheet } from "@/hooks/buffer/use-buffer-post-sheet";
import {
  bufferChannelsState,
  bufferPostSheetHookWrapper,
  defaultBufferChannel,
  prepareContentDraftSaveCalls,
  prepareContentDraftsState,
} from "@/tests/imageReference/helpers/bufferHook";

const IMAGE = "https://cdn.example.com/diego-look.jpg";
const CAPTION = "A red Nike jacket with sea blue jeans.";

describe("agent caption on the post sheet", () => {
  beforeEach(() => {
    bufferChannelsState.channels = [defaultBufferChannel];
    bufferChannelsState.isPending = false;
    bufferChannelsState.isError = false;
    prepareContentDraftsState.drafts = [];
    prepareContentDraftsState.isPending = false;
    prepareContentDraftsState.isError = false;
    prepareContentDraftSaveCalls.length = 0;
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
});
