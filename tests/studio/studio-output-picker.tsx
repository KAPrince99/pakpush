import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StudioOutputPicker } from "@/features/studio/components/studio-output-picker";
import { useStudioPublishImages } from "@/hooks/studio/use-studio-publish-images";
import type { StudioPublishImage } from "@/lib/buffer/studio-publish-images";

vi.mock("@/hooks/studio/use-studio-publish-images", () => ({
  useStudioPublishImages: vi.fn(),
}));

const useStudioPublishImagesMock = vi.mocked(useStudioPublishImages);

const front: StudioPublishImage = {
  id: "flat-lay:1",
  imageUrl: "https://cdn.example.com/front.jpg",
  createdAt: "2026-01-01T00:00:00.000Z",
  kind: "flat-lay",
  label: "Flat Lay image",
};

const back: StudioPublishImage = {
  id: "on-model:2:front",
  imageUrl: "https://cdn.example.com/back.jpg",
  createdAt: "2026-01-02T00:00:00.000Z",
  kind: "on-model",
  label: "On-Model front image",
};

function mockImages(items: StudioPublishImage[], extras: Partial<{
  isListLoading: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
}> = {}) {
  useStudioPublishImagesMock.mockReturnValue({
    data: {
      pages: [{ items, hasMore: Boolean(extras.hasNextPage) }],
      pageParams: [0],
    },
    isListLoading: extras.isListLoading ?? false,
    isError: false,
    refetch: vi.fn(),
    fetchNextPage: vi.fn(),
    hasNextPage: extras.hasNextPage ?? false,
    isFetchingNextPage: extras.isFetchingNextPage ?? false,
  } as unknown as ReturnType<typeof useStudioPublishImages>);
}

describe("StudioOutputPicker", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows boxy skeletons while images are loading", () => {
    useStudioPublishImagesMock.mockReturnValue({
      data: undefined,
      isListLoading: true,
      isError: false,
      refetch: vi.fn(),
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as unknown as ReturnType<typeof useStudioPublishImages>);

    const { container } = render(<StudioOutputPicker onSelect={vi.fn()} />);

    expect(container.querySelectorAll(".animate-pulse")).toHaveLength(6);
  });

  it("shows the empty message when there are no studio images", () => {
    mockImages([]);

    render(
      <StudioOutputPicker
        onSelect={vi.fn()}
        emptyMessage="No publishable Studio images yet. Generate one first."
      />,
    );

    expect(
      screen.getByText("No publishable Studio images yet. Generate one first."),
    ).toBeInTheDocument();
  });

  it("calls onSelect with the chosen studio image in single mode", () => {
    const onSelect = vi.fn();
    mockImages([front, back]);

    render(<StudioOutputPicker selectionMode="single" onSelect={onSelect} />);

    fireEvent.click(screen.getByRole("button", { name: "Use Flat Lay image" }));

    expect(onSelect).toHaveBeenCalledWith(front);
  });

  it("toggles selection in multiple mode", () => {
    const onToggle = vi.fn();
    mockImages([front, back]);

    const { rerender } = render(
      <StudioOutputPicker
        selectionMode="multiple"
        selectedIds={[]}
        onToggle={onToggle}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Select Flat Lay image" }));
    expect(onToggle).toHaveBeenCalledWith(front);

    rerender(
      <StudioOutputPicker
        selectionMode="multiple"
        selectedIds={[front.id]}
        onToggle={onToggle}
      />,
    );

    expect(screen.getByRole("button", { name: "Deselect Flat Lay image" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("shows boxy skeletons while the next page is loading", () => {
    mockImages([front], { hasNextPage: true, isFetchingNextPage: true });

    const { container } = render(<StudioOutputPicker onSelect={vi.fn()} />);

    expect(container.querySelectorAll(".animate-pulse")).toHaveLength(4);
  });
});
