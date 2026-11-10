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
      isCompleted: () => false,
      markCompleted: vi.fn(),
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

  it("does not start when the tour is already completed", () => {
    const storage = {
      isCompleted: () => true,
      markCompleted: vi.fn(),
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
    expect(storage.markCompleted).not.toHaveBeenCalled();
  });

  it("marks storage completed when completeTour runs", () => {
    const storage = {
      isCompleted: () => false,
      markCompleted: vi.fn(),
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

    expect(storage.markCompleted).toHaveBeenCalledOnce();
    expect(result.current.step).toBe("completed");
  });
});
