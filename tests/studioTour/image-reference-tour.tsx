import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { useImageReferenceTour } from "@/features/studio-tour/image-reference/use-image-reference-tour";
import {
  createUploadedGarment,
  createUploadedPhoto,
} from "@/tests/imageReference/helpers/fixtures";
import { setMockActiveGeneration } from "@/tests/imageReference/helpers/generateHook";
import { createMockTourPersistence } from "@/tests/studioTour/helpers/mock-persistence";

vi.mock("@/hooks/studio-onboarding/use-studio-tour-persistence", () => ({
  useStudioTourPersistence: () => createMockTourPersistence(),
}));

describe("useImageReferenceTour", () => {
  beforeEach(() => {
    useImageReferenceStore.getState().resetSession();
    setMockActiveGeneration(null);
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("keeps Top and Bottom as separate steps", () => {
    const { result } = renderHook(() => useImageReferenceTour());

    act(() => {
      vi.advanceTimersByTime(1000);
      result.current.startSpotlight();
    });
    expect(result.current.spotlight?.targetId).toBe(
      "image-reference-editor-reference",
    );

    act(() => {
      useImageReferenceStore
        .getState()
        .setReference(createUploadedPhoto("reference.jpg"));
    });
    expect(result.current.spotlight?.targetId).toBe(
      "image-reference-editor-model",
    );

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe(
      "image-reference-editor-top",
    );

    act(() => {
      useImageReferenceStore
        .getState()
        .setGarmentFront("top", createUploadedGarment("top.jpg", true));
    });
    expect(result.current.spotlight?.targetId).toBe(
      "image-reference-editor-bottom",
    );

    act(() => {
      useImageReferenceStore
        .getState()
        .setGarmentFront("bottom", createUploadedGarment("bottom.jpg", true));
    });
    expect(result.current.spotlight?.targetId).toBe(
      "image-reference-generation-note",
    );

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe(
      "image-reference-session-items",
    );
    expect(result.current.spotlight?.title).toBe("Preview");

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe(
      "image-reference-editor-generate",
    );
  });

  it("advances with Got it without requiring uploads", () => {
    const { result } = renderHook(() => useImageReferenceTour());

    act(() => {
      vi.advanceTimersByTime(1000);
      result.current.startSpotlight();
    });
    expect(result.current.spotlight?.targetId).toBe(
      "image-reference-editor-reference",
    );

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe(
      "image-reference-editor-model",
    );

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe(
      "image-reference-editor-top",
    );

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe(
      "image-reference-editor-bottom",
    );

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe(
      "image-reference-generation-note",
    );
  });

  it("advances past Model automatically when a model is chosen", () => {
    const { result } = renderHook(() => useImageReferenceTour());

    act(() => {
      vi.advanceTimersByTime(1000);
      result.current.startSpotlight();
      useImageReferenceStore
        .getState()
        .setReference(createUploadedPhoto("reference.jpg"));
    });
    expect(result.current.spotlight?.targetId).toBe(
      "image-reference-editor-model",
    );

    act(() => {
      useImageReferenceStore.getState().setSelectedModelId("amani");
    });
    expect(result.current.spotlight?.targetId).toBe(
      "image-reference-editor-top",
    );
  });
});
