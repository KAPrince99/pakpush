import { cleanup, renderHook, act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useLibraryListFilters } from "@/hooks/library/use-library-list-filters";

const navigation = vi.hoisted(() => ({
  pathname: "/library",
  params: new URLSearchParams(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useSearchParams: () => navigation.params,
}));

describe("useLibraryListFilters search debounce", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    navigation.pathname = "/library";
    navigation.params = new URLSearchParams();
    window.history.replaceState(window.history.state, "", "/library");
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("keeps the input draft immediate but delays the committed query and URL", () => {
    const { result } = renderHook(() => useLibraryListFilters());

    act(() => {
      result.current.changeSearch("su");
    });
    expect(result.current.searchDraft).toBe("su");
    expect(result.current.filters.q).toBe("");
    expect(window.location.search).toBe("");

    act(() => {
      result.current.changeSearch("sum");
    });
    act(() => {
      vi.advanceTimersByTime(399);
    });
    expect(result.current.filters.q).toBe("");

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.filters.q).toBe("sum");
    expect(window.location.search).toBe("?q=sum");
  });

  it("does not call router navigation APIs while typing search", () => {
    const replaceState = vi.spyOn(window.history, "replaceState");
    const { result } = renderHook(() => useLibraryListFilters());

    act(() => {
      result.current.changeSearch("coat");
    });
    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(replaceState).toHaveBeenCalled();
    expect(window.location.pathname + window.location.search).toBe(
      "/library?q=coat",
    );
  });

  it("clears search immediately", () => {
    navigation.params = new URLSearchParams("q=coat");
    window.history.replaceState(window.history.state, "", "/library?q=coat");

    const { result } = renderHook(() => useLibraryListFilters());
    expect(result.current.filters.q).toBe("coat");

    act(() => {
      result.current.clearSearch();
    });

    expect(result.current.searchDraft).toBe("");
    expect(result.current.filters.q).toBe("");
    expect(window.location.pathname + window.location.search).toBe("/library");
  });

  it("updates the tool filter instantly from browse URL publishes", async () => {
    const { replaceLibraryBrowseTool } = await import(
      "@/features/library/library-browse-url"
    );
    const { result } = renderHook(() => useLibraryListFilters());

    act(() => {
      replaceLibraryBrowseTool("flat-lay");
    });

    expect(result.current.filters.tool).toBe("flat-lay");
    expect(window.location.search).toBe("?tool=flat-lay");
  });
});
