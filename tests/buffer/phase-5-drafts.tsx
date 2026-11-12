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
  prepareContentDraftDeleteCalls,
  prepareContentDraftSaveCalls,
  prepareContentDraftsState,
} from "@/tests/imageReference/helpers/bufferHook";

const IMAGE_A = "https://cdn.example.com/look-a.jpg";

const facebookChannel = {
  id: "channel-facebook",
  name: "Facebook",
  service: "facebook",
  organizationName: "Pak",
};

describe("Phase 5 prepare content drafts", () => {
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
    prepareContentDraftsState.isPending = false;
    prepareContentDraftsState.isError = false;
    prepareContentDraftSaveCalls.length = 0;
    prepareContentDraftDeleteCalls.length = 0;
  });

  it("shows drafts as pending while an empty list is still fetching", async () => {
    prepareContentDraftsState.drafts = [];
    prepareContentDraftsState.isPending = true;

    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    act(() => {
      result.current.openDrafts();
    });

    expect(result.current.viewingDrafts).toBe(true);
    expect(result.current.draftsPending).toBe(true);
    expect(result.current.drafts).toEqual([]);
  });

  it("allows saving an image-only draft and rejects a blank sheet", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds.length).toBeGreaterThan(0);
    });

    expect(result.current.canSaveDraft).toBe(true);
    expect(result.current.isDirty).toBe(false);
    expect(result.current.requestClose()).toBe("close");

    await act(async () => {
      await result.current.saveDraft();
    });

    expect(prepareContentDraftSaveCalls).toHaveLength(1);
    expect(result.current.activeDraftId).toBeTruthy();
    expect(result.current.isDirty).toBe(false);

    act(() => {
      result.current.removeImageAt(0);
      result.current.setCaption("");
    });

    expect(result.current.canSaveDraft).toBe(false);
  });

  it("prompts on dirty close and restores per-channel captions from a draft", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds).toEqual([
        defaultBufferChannel.id,
        facebookChannel.id,
      ]);
    });

    act(() => {
      result.current.setCaption("Shared seed");
      result.current.toggleEditSeparately();
    });
    act(() => {
      result.current.setCaption("Instagram only");
    });

    expect(result.current.isDirty).toBe(true);
    act(() => {
      expect(result.current.requestClose()).toBe("confirm");
    });
    expect(result.current.confirmingClose).toBe(true);

    await act(async () => {
      await result.current.saveDraft();
    });

    expect(result.current.isDirty).toBe(false);
    expect(result.current.confirmingClose).toBe(false);

    const saved = prepareContentDraftsState.drafts[0];
    expect(saved).toBeTruthy();

    const second = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });
    await waitFor(() => {
      expect(second.result.current.selectedIds.length).toBeGreaterThan(0);
    });

    act(() => {
      second.result.current.hydrateFromDraft(saved!);
    });

    expect(second.result.current.activeDraftId).toBe(saved!.id);
    expect(second.result.current.editSeparately).toBe(true);
    expect(
      second.result.current.captionsByChannelId[defaultBufferChannel.id],
    ).toBe("Instagram only");
    expect(
      second.result.current.captionsByChannelId[facebookChannel.id],
    ).toBe("Shared seed");
    expect(second.result.current.isDirty).toBe(false);
  });

  it("deletes the active draft after a successful publish", async () => {
    const { result } = renderHook(() => useBufferPostSheet([IMAGE_A]), { wrapper: bufferPostSheetHookWrapper });

    await waitFor(() => {
      expect(result.current.selectedIds.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.setCaption("Ready to queue");
    });

    await act(async () => {
      await result.current.saveDraft();
    });

    const draftId = result.current.activeDraftId;
    expect(draftId).toBeTruthy();

    await act(async () => {
      await result.current.onSubmit();
    });

    await waitFor(() => {
      expect(result.current.postedMessage).toBeTruthy();
    });

    expect(prepareContentDraftDeleteCalls).toContain(draftId);
    expect(result.current.activeDraftId).toBeNull();
  });
});
