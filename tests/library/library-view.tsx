import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LibraryView } from "@/features/library/components/library-view";
import { DEFAULT_LIBRARY_LIST_FILTERS } from "@/features/library/list-filters";
import { useLibraryItems } from "@/hooks/library/use-library-items";
import { useLibraryListFilters } from "@/hooks/library/use-library-list-filters";

vi.mock("@/hooks/library/use-library-items", () => ({
  useLibraryItems: vi.fn(),
}));

vi.mock("@/hooks/library/use-library-list-filters", () => ({
  useLibraryListFilters: vi.fn(),
}));

vi.mock("@/hooks/library/use-delete-library-items", () => ({
  useDeleteLibraryItems: () => ({
    mutate: vi.fn(),
    reset: vi.fn(),
    isPending: false,
    isError: false,
    data: undefined,
  }),
}));

const useLibraryItemsMock = vi.mocked(useLibraryItems);
const useLibraryListFiltersMock = vi.mocked(useLibraryListFilters);

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

describe("library view states", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    useLibraryListFiltersMock.mockReturnValue({
      filters: DEFAULT_LIBRARY_LIST_FILTERS,
      searchDraft: "",
      isPending: false,
      changeSearch: vi.fn(),
      clearSearch: vi.fn(),
    });
  });

  it("shows a skeleton while the library list is still loading", () => {
    useLibraryItemsMock.mockReturnValue({
      data: undefined,
      isListLoading: true,
      isBrowseLoading: true,
      isError: false,
      isSuccess: false,
      refetch: vi.fn(),
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as unknown as ReturnType<typeof useLibraryItems>);

    const { container } = renderWithQuery(<LibraryView />);

    expect(screen.queryByText("No generations yet")).not.toBeInTheDocument();
    expect(container.querySelector(".animate-pulse")).toBeTruthy();
  });

  it("shows the box skeleton while a tab or search fetch is in flight", () => {
    useLibraryItemsMock.mockReturnValue({
      data: { pages: [{ items: [], hasMore: false }], pageParams: [0] },
      isListLoading: false,
      isBrowseLoading: true,
      isError: false,
      isSuccess: true,
      refetch: vi.fn(),
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as unknown as ReturnType<typeof useLibraryItems>);

    const { container } = renderWithQuery(<LibraryView />);

    expect(screen.queryByText("No generations yet")).not.toBeInTheDocument();
    expect(container.querySelector(".animate-pulse")).toBeTruthy();
  });

  it("shows the empty state when there are no saved looks", () => {
    useLibraryItemsMock.mockReturnValue({
      data: { pages: [{ items: [], hasMore: false }], pageParams: [0] },
      isListLoading: false,
      isBrowseLoading: false,
      isError: false,
      isSuccess: true,
      refetch: vi.fn(),
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as unknown as ReturnType<typeof useLibraryItems>);

    renderWithQuery(<LibraryView />);

    expect(screen.getByText("No generations yet")).toBeInTheDocument();
    expect(
      screen.getByText(
        /Completed Flat Lay, On-Model, and Image Reference projects will appear here/i,
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /go to apps/i })).toHaveAttribute(
      "href",
      "/apps",
    );
  });

  it("shows filtered empty copy when browse filters are active", () => {
    useLibraryListFiltersMock.mockReturnValue({
      filters: { ...DEFAULT_LIBRARY_LIST_FILTERS, tool: "flat-lay" },
      searchDraft: "",
      isPending: false,
      changeSearch: vi.fn(),
      clearSearch: vi.fn(),
    });
    useLibraryItemsMock.mockReturnValue({
      data: { pages: [{ items: [], hasMore: false }], pageParams: [0] },
      isListLoading: false,
      isBrowseLoading: false,
      isError: false,
      isSuccess: true,
      refetch: vi.fn(),
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as unknown as ReturnType<typeof useLibraryItems>);

    renderWithQuery(<LibraryView />);

    expect(screen.getByText("No matching projects")).toBeInTheDocument();
  });

  it("shows the error state when the library list fails", () => {
    const refetch = vi.fn();
    useLibraryItemsMock.mockReturnValue({
      data: undefined,
      isListLoading: false,
      isBrowseLoading: false,
      isError: true,
      isSuccess: false,
      refetch,
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as unknown as ReturnType<typeof useLibraryItems>);

    renderWithQuery(<LibraryView />);

    expect(screen.getByText(/couldn't load your library/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
  });

  it("renders project search without in-page tool tabs", () => {
    useLibraryItemsMock.mockReturnValue({
      data: { pages: [{ items: [], hasMore: false }], pageParams: [0] },
      isListLoading: false,
      isBrowseLoading: false,
      isError: false,
      isSuccess: true,
      refetch: vi.fn(),
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as unknown as ReturnType<typeof useLibraryItems>);

    renderWithQuery(<LibraryView />);

    expect(screen.getByLabelText(/search projects/i)).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });
});
