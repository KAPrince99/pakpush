import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useStudioTourController } from "@/features/studio-tour/use-studio-tour-controller";

describe("useStudioTourController", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("moves from idle to welcome after the start delay", () => {
    const storage = {
      isDismissed: () => false,
      dismiss: vi.fn(),
    };

    const { result } = renderHook(() =>
      useStudioTourController({
        storage,
        startDelayMs: 1000,
      }),
    );

    expect(result.current.step).toBe("idle");

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.step).toBe("welcome");
  });

  it("does not start when the tour is already dismissed", () => {
    const storage = {
      isDismissed: () => true,
      dismiss: vi.fn(),
    };

    const { result } = renderHook(() =>
      useStudioTourController({
        storage,
        startDelayMs: 1000,
      }),
    );

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.step).toBe("idle");
    expect(storage.dismiss).not.toHaveBeenCalled();
  });

  it("does not start when enabled is false", () => {
    const storage = {
      isDismissed: () => false,
      dismiss: vi.fn(),
    };

    const { result } = renderHook(() =>
      useStudioTourController({
        storage,
        enabled: false,
        startDelayMs: 1000,
      }),
    );

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.step).toBe("idle");
  });

  it("marks skipped when skipTour runs", () => {
    const storage = {
      isDismissed: () => false,
      dismiss: vi.fn(),
    };

    const { result } = renderHook(() =>
      useStudioTourController({
        storage,
        startDelayMs: 1000,
      }),
    );

    act(() => {
      result.current.skipTour();
    });

    expect(storage.dismiss).toHaveBeenCalledWith("skipped");
    expect(result.current.step).toBe("completed");
  });

  it("marks completed when completeTour runs", () => {
    const storage = {
      isDismissed: () => false,
      dismiss: vi.fn(),
    };

    const { result } = renderHook(() =>
      useStudioTourController({
        storage,
        startDelayMs: 1000,
      }),
    );

    act(() => {
      result.current.completeTour();
    });

    expect(storage.dismiss).toHaveBeenCalledWith("completed");
    expect(result.current.step).toBe("completed");
  });
});
