import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BufferPostImagePicker } from "@/features/buffer/components/buffer-post-image-picker";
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

describe("Buffer post image picker", () => {
  afterEach(() => {
    cleanup();
  });

  it("lets the user select multiple images before confirming", () => {
    const onConfirm = vi.fn();
    useStudioPublishImagesMock.mockReturnValue({
      data: {
        pages: [{ items: [front, back], hasMore: false }],
        pageParams: [0],
      },
      isListLoading: false,
      isError: false,
      refetch: vi.fn(),
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as unknown as ReturnType<typeof useStudioPublishImages>);

    render(
      <BufferPostImagePicker
        remainingSlots={5}
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByRole("button", { name: "Add" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Select Flat Lay image" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Select On-Model front image" }),
    );

    expect(screen.getByText("2 selected")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Add 2" }));

    expect(onConfirm).toHaveBeenCalledWith([front.imageUrl, back.imageUrl]);
  });
});
