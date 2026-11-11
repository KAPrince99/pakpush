import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useBufferPostTour } from "@/features/studio-tour/buffer-post/use-buffer-post-tour";
import { createMockTourPersistence } from "@/tests/studioTour/helpers/mock-persistence";

const persistence = createMockTourPersistence();

vi.mock("@/hooks/studio-onboarding/use-studio-tour-persistence", () => ({
  useStudioTourPersistence: () => persistence,
}));

describe("useBufferPostTour", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    persistence.storage.isDismissed = vi.fn(() => false);
    persistence.storage.dismiss = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("starts on images after 1s with no welcome", () => {
    const { result } = renderHook(() => useBufferPostTour());

    expect(result.current.phase).toBe("idle");

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.phase).toBe("spotlight");
    expect(result.current.spotlight?.targetId).toBe("buffer-post-editor-images");
    expect(result.current.spotlight?.actionLabel).toBe("Got it");
  });

  it("advances with Got it through every step then shows You are all set", () => {
    const { result } = renderHook(() => useBufferPostTour());

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    const expected = [
      "buffer-post-editor-images",
      "buffer-post-editor-channels",
      "buffer-post-editor-customise",
      "buffer-post-editor-caption",
      "buffer-post-editor-timing",
      "buffer-post-editor-actions",
    ];

    for (const targetId of expected) {
      expect(result.current.spotlight?.targetId).toBe(targetId);
      act(() => {
        result.current.spotlightAction?.();
      });
    }

    expect(result.current.phase).toBe("done");
    expect(result.current.completion.title).toBe("You are all set");
    expect(result.current.completionAction).toBeTypeOf("function");
    expect(persistence.storage.dismiss).not.toHaveBeenCalled();

    act(() => {
      result.current.completionAction?.();
    });

    expect(result.current.phase).toBe("completed");
    expect(persistence.storage.dismiss).toHaveBeenCalledWith("completed");
  });

  it("completes when Skip tour runs", () => {
    const { result } = renderHook(() => useBufferPostTour());

    act(() => {
      vi.advanceTimersByTime(1000);
      result.current.skipTour();
    });

    expect(result.current.phase).toBe("completed");
    expect(persistence.storage.dismiss).toHaveBeenCalledWith("skipped");
  });
});
