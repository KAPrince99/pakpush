import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { shouldRefreshSettledGeneration } from "@/hooks/generations/generation-settle";
import { useInvalidateLibraryOnSettle } from "@/hooks/library/use-invalidate-library-on-settle";
import { useInvalidateUsageOnSettle } from "@/hooks/usage/use-invalidate-usage-on-settle";
import { bufferKeys, libraryKeys, usageKeys } from "@/lib/query/keys";
import type { GenerationStatus } from "@/types/generation";

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

function libraryInvalidated(queryClient: QueryClient) {
  return queryClient
    .getQueryCache()
    .findAll({ queryKey: libraryKeys.all })
    .some((query) => query.state.isInvalidated);
}

describe("shouldRefreshSettledGeneration", () => {
  it("refreshes a look that is already done on the first check", () => {
    const settledIds = new Set<string>();

    expect(
      shouldRefreshSettledGeneration("look-first-done", "completed", settledIds),
    ).toBe(true);
    expect(
      shouldRefreshSettledGeneration("look-first-done", "completed", settledIds),
    ).toBe(false);
  });

  it("refreshes again after a retry goes back to making", () => {
    const settledIds = new Set<string>();

    expect(
      shouldRefreshSettledGeneration("look-retry", "failed", settledIds),
    ).toBe(true);
    expect(
      shouldRefreshSettledGeneration("look-retry", "processing", settledIds),
    ).toBe(false);
    expect(
      shouldRefreshSettledGeneration("look-retry", "completed", settledIds),
    ).toBe(true);
  });
});

describe("settle cache refresh", () => {
  it("refreshes Library and credits when the first status is already done", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    queryClient.setQueryData(libraryKeys.list(), { pages: [] });
    queryClient.setQueryData(usageKeys.summary("month"), { balance: 4 });
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    renderHook(
      () => {
        useInvalidateLibraryOnSettle("look-already-done", "completed");
        useInvalidateUsageOnSettle("look-already-done", "completed");
      },
      { wrapper: createWrapper(queryClient) },
    );

    await waitFor(() => {
      expect(invalidate).toHaveBeenCalledWith({ queryKey: libraryKeys.all });
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: bufferKeys.studioImages(),
      });
      expect(invalidate).toHaveBeenCalledWith({ queryKey: usageKeys.all });
    });
  });

  it("refreshes Library and credits when the first status is already failed", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    renderHook(
      () => {
        useInvalidateLibraryOnSettle("look-already-failed", "failed");
        useInvalidateUsageOnSettle("look-already-failed", "failed");
      },
      { wrapper: createWrapper(queryClient) },
    );

    await waitFor(() => {
      expect(invalidate).toHaveBeenCalledWith({ queryKey: libraryKeys.all });
      expect(invalidate).toHaveBeenCalledWith({ queryKey: usageKeys.all });
    });
  });

  it("still refreshes when a look goes from making to done", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    const { rerender } = renderHook(
      ({ status }: { status: GenerationStatus }) => {
        useInvalidateLibraryOnSettle("look-making-then-done", status);
        useInvalidateUsageOnSettle("look-making-then-done", status);
      },
      {
        initialProps: { status: "processing" as GenerationStatus },
        wrapper: createWrapper(queryClient),
      },
    );

    expect(invalidate).not.toHaveBeenCalled();

    rerender({ status: "completed" });

    await waitFor(() => {
      expect(invalidate).toHaveBeenCalledWith({ queryKey: libraryKeys.all });
      expect(invalidate).toHaveBeenCalledWith({ queryKey: usageKeys.all });
    });
  });

  it("does not refresh a second time for the same finished look", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    queryClient.setQueryData(libraryKeys.list(), { pages: [] });
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    const { rerender } = renderHook(
      ({ status }: { status: GenerationStatus }) => {
        useInvalidateLibraryOnSettle("look-same-finish", status);
        useInvalidateUsageOnSettle("look-same-finish", status);
      },
      {
        initialProps: { status: "completed" as GenerationStatus },
        wrapper: createWrapper(queryClient),
      },
    );

    await waitFor(() => {
      expect(invalidate).toHaveBeenCalled();
    });

    const callsAfterFirstFinish = invalidate.mock.calls.length;
    rerender({ status: "completed" });

    expect(invalidate.mock.calls.length).toBe(callsAfterFirstFinish);
    expect(libraryInvalidated(queryClient)).toBe(true);
  });

  it("refreshes when a new look id arrives already finished", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    const { rerender } = renderHook(
      ({
        generationId,
        status,
      }: {
        generationId: string;
        status: GenerationStatus;
      }) => {
        useInvalidateLibraryOnSettle(generationId, status);
        useInvalidateUsageOnSettle(generationId, status);
      },
      {
        initialProps: {
          generationId: "look-first",
          status: "completed" as GenerationStatus,
        },
        wrapper: createWrapper(queryClient),
      },
    );

    await waitFor(() => {
      expect(invalidate).toHaveBeenCalled();
    });

    const callsAfterFirstLook = invalidate.mock.calls.length;

    rerender({ generationId: "look-second", status: "completed" });

    await waitFor(() => {
      expect(invalidate.mock.calls.length).toBeGreaterThan(callsAfterFirstLook);
    });
  });
});
