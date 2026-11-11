import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import type { FlatLayProductPhoto } from "@/features/flat-lay/types";
import { STUDIO_TOUR_POST_DELAY_MS } from "@/features/studio-tour/constants";
import { useFlatLayTour } from "@/features/studio-tour/flat-lay/use-flat-lay-tour";
import { createUploadedPhoto } from "@/tests/imageReference/helpers/fixtures";
import {
  resetMockFlatLayStudioGenerate,
  setMockFlatLayStudioGenerate,
} from "@/tests/flatLay/helpers/generateHook";
import { createMockTourPersistence } from "@/tests/studioTour/helpers/mock-persistence";

vi.mock("@/hooks/studio-onboarding/use-studio-tour-persistence", () => ({
  useStudioTourPersistence: () => createMockTourPersistence(),
}));

function createProductPhoto(name = "product.jpg"): FlatLayProductPhoto {
  return {
    ...createUploadedPhoto(name),
    id: crypto.randomUUID(),
    confirmed: true,
  };
}

describe("useFlatLayTour", () => {
  beforeEach(() => {
    useFlatLayStore.getState().resetSession();
    resetMockFlatLayStudioGenerate();
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("advances with Got it without requiring uploads", () => {
    const { result } = renderHook(() => useFlatLayTour());

    act(() => {
      vi.advanceTimersByTime(1000);
      result.current.startSpotlight();
    });
    expect(result.current.spotlight?.targetId).toBe("flat-lay-editor-product");

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe(
      "flat-lay-editor-background",
    );

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe("flat-lay-generation-note");

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe("flat-lay-session-items");

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe("flat-lay-editor-generate");
  });

  it("advances Upload → Background → Prompt → Preview → Generate → Post", () => {
    const { result, rerender } = renderHook(() => useFlatLayTour());

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.phase).toBe("welcome");

    act(() => {
      result.current.startSpotlight();
    });
    expect(result.current.phase).toBe("spotlight");
    expect(result.current.spotlight?.targetId).toBe("flat-lay-editor-product");

    act(() => {
      useFlatLayStore.getState().addProductPhotos([createProductPhoto()]);
    });
    expect(result.current.spotlight?.targetId).toBe(
      "flat-lay-editor-background",
    );

    act(() => {
      useFlatLayStore.getState().setBackgroundPreset("white");
    });
    expect(result.current.spotlight?.targetId).toBe("flat-lay-generation-note");

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe("flat-lay-session-items");
    expect(result.current.spotlight?.title).toBe("Preview");

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe("flat-lay-editor-generate");

    act(() => {
      useFlatLayStore.getState().setActiveGenerationId("gen-1");
      setMockFlatLayStudioGenerate({ isGenerating: true });
      rerender();
    });
    expect(result.current.spotlightHidden).toBe(true);

    act(() => {
      setMockFlatLayStudioGenerate({
        isGenerating: false,
        hasGeneratedResult: true,
        outputUrl: "/dummy/front.jpeg",
        status: "completed",
      });
      rerender();
    });
    expect(result.current.spotlightHidden).toBe(true);
    expect(result.current.spotlight?.targetId).toBe("flat-lay-editor-generate");

    // Re-renders during the wait must not reset the 2s post spotlight timer.
    act(() => {
      vi.advanceTimersByTime(STUDIO_TOUR_POST_DELAY_MS / 2);
      rerender();
      rerender();
      vi.advanceTimersByTime(STUDIO_TOUR_POST_DELAY_MS / 2);
    });
    expect(result.current.spotlight?.targetId).toBe(
      "studio-toolbar-post-to-socials",
    );
    expect(result.current.spotlight?.title).toBe("Post to socials");
    expect(result.current.spotlightHidden).toBe(false);

    act(() => {
      result.current.spotlightExitAction?.();
    });
    expect(result.current.phase).toBe("completed");
  });
});
