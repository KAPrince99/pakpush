import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { useOnModelTour } from "@/features/studio-tour/on-model/use-on-model-tour";
import {
  createUploadedGarment,
  createUploadedPhoto,
} from "@/tests/imageReference/helpers/fixtures";
import { resetMockOnModelStudioGenerate } from "@/tests/onModel/helpers/generateHook";
import { createMockTourPersistence } from "@/tests/studioTour/helpers/mock-persistence";

vi.mock("@/hooks/studio-onboarding/use-studio-tour-persistence", () => ({
  useStudioTourPersistence: () => createMockTourPersistence(),
}));

describe("useOnModelTour", () => {
  beforeEach(() => {
    useOnModelStore.getState().resetSession();
    resetMockOnModelStudioGenerate();
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("does not skip Bottom after Top is added", () => {
    const { result } = renderHook(() => useOnModelTour());

    act(() => {
      vi.advanceTimersByTime(1000);
      result.current.startSpotlight();
    });
    expect(result.current.spotlight?.targetId).toBe("on-model-editor-model");

    act(() => {
      useOnModelStore.getState().setSelectedModelId("amani");
    });
    expect(result.current.spotlight?.targetId).toBe("on-model-editor-top");

    act(() => {
      useOnModelStore
        .getState()
        .setGarmentFront("top", createUploadedGarment("top.jpg", true));
    });
    expect(result.current.spotlight?.targetId).toBe("on-model-editor-bottom");

    act(() => {
      useOnModelStore
        .getState()
        .setGarmentFront("bottom", createUploadedGarment("bottom.jpg", true));
    });
    expect(result.current.spotlight?.targetId).toBe(
      "on-model-editor-background",
    );

    act(() => {
      useOnModelStore.getState().setBackgroundPreset("white");
    });
    expect(result.current.spotlight?.targetId).toBe("on-model-generation-note");

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe("on-model-session-items");
    expect(result.current.spotlight?.title).toBe("Preview");

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe("on-model-editor-generate");
  });

  it("advances with Got it without requiring uploads", () => {
    const { result } = renderHook(() => useOnModelTour());

    act(() => {
      vi.advanceTimersByTime(1000);
      result.current.startSpotlight();
    });
    expect(result.current.spotlight?.targetId).toBe("on-model-editor-model");

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe("on-model-editor-top");

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe("on-model-editor-bottom");

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe(
      "on-model-editor-background",
    );

    act(() => {
      result.current.spotlightAction?.();
    });
    expect(result.current.spotlight?.targetId).toBe("on-model-generation-note");
  });

  it("hides the spotlight while a garment upload sheet is open", () => {
    const { result } = renderHook(() => useOnModelTour());

    act(() => {
      vi.advanceTimersByTime(1000);
      result.current.startSpotlight();
      useOnModelStore.getState().setSelectedModelId("amani");
      useOnModelStore.getState().openGarmentUploadSheet("top");
    });

    expect(result.current.spotlight?.targetId).toBe("on-model-editor-top");
    expect(result.current.spotlightHidden).toBe(true);
  });

  it("can complete from an uploaded model photo path", () => {
    const { result } = renderHook(() => useOnModelTour());

    act(() => {
      vi.advanceTimersByTime(1000);
      result.current.startSpotlight();
      useOnModelStore
        .getState()
        .setUploadedModel(createUploadedPhoto("model.jpg"));
    });

    expect(result.current.spotlight?.targetId).toBe("on-model-editor-top");
  });
});
