import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BufferDuplicateImageDialog } from "@/features/buffer/components/buffer-duplicate-image-dialog";

const front = "https://cdn.example.com/front.jpg";
const back = "https://cdn.example.com/back.jpg";

describe("Buffer duplicate image dialog", () => {
  afterEach(() => {
    cleanup();
  });

  it("asks whether to add a single image that already exists and shows a preview", () => {
    render(
      <BufferDuplicateImageDialog
        imageUrls={[front]}
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Image already exists")).toBeInTheDocument();
    expect(
      screen.getByText("This image is already in the post. Do you still want to add it?"),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Image already in the post" })).toHaveAttribute(
      "src",
      front,
    );
  });

  it("asks whether to add multiple images that already exist and shows previews", () => {
    render(
      <BufferDuplicateImageDialog
        imageUrls={[front, back]}
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );

    expect(screen.getByText("Images already exist")).toBeInTheDocument();
    expect(
      screen.getByText(
        "2 of these images are already in the post. Do you still want to add them?",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: "Image already in the post" })).toHaveLength(2);
  });

  it("calls onCancel when No is clicked", () => {
    const onCancel = vi.fn();
    render(
      <BufferDuplicateImageDialog
        imageUrls={[front]}
        onCancel={onCancel}
        onConfirm={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "No" }));

    expect(onCancel).toHaveBeenCalled();
  });

  it("calls onConfirm when Yes is clicked", () => {
    const onConfirm = vi.fn();
    render(
      <BufferDuplicateImageDialog
        imageUrls={[front]}
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Yes" }));

    expect(onConfirm).toHaveBeenCalled();
  });
});
