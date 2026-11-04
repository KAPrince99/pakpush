import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LibraryView } from "@/features/library/components/library-view";
import { useLibraryItems } from "@/hooks/library/use-library-items";

vi.mock("@/hooks/library/use-library-items", () => ({
  useLibraryItems: vi.fn(),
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

describe("library view states", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows the empty state when there are no saved looks", () => {
    useLibraryItemsMock.mockReturnValue({
      data: { pages: [{ items: [], hasMore: false }], pageParams: [0] },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as unknown as ReturnType<typeof useLibraryItems>);

    render(<LibraryView />);

    expect(screen.getByText("No generations yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /go to apps/i })).toHaveAttribute(
      "href",
      "/apps",
    );
  });

  it("shows the error state when the library list fails", () => {
    const refetch = vi.fn();
    useLibraryItemsMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch,
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as unknown as ReturnType<typeof useLibraryItems>);

    render(<LibraryView />);

    expect(screen.getByText(/couldn't load your library/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
  });
});
