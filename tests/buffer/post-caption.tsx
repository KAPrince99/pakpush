import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BufferPostCaption } from "@/features/buffer/components/buffer-post-caption";
import { BUFFER_CAPTION_MAX_LENGTH } from "@/lib/buffer/caption";

describe("Buffer post caption", () => {
  afterEach(() => {
    cleanup();
  });

  it("keeps the caption text box with Post selected inside it", () => {
    render(
      <BufferPostCaption
        value=""
        disabled={false}
        edited={false}
        onChange={vi.fn()}
      />,
    );

    const field = screen.getByRole("textbox", { name: "Caption" });
    expect(field).toHaveAttribute("placeholder", "Write a caption…");
    expect(screen.getByRole("button", { name: "Post" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Reel" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Story" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add emoji" })).toBeInTheDocument();
    expect(screen.queryByText("Caption", { selector: "p" })).not.toBeInTheDocument();
  });


  it("shows the character count", () => {
    render(
      <BufferPostCaption
        value="Hello"
        disabled={false}
        edited={false}
        onChange={vi.fn()}
      />,
    );

    expect(
      screen.getByText(`5 / ${BUFFER_CAPTION_MAX_LENGTH}`),
    ).toBeInTheDocument();
  });

  it("shows Edited when the caption has changed", () => {
    render(
      <BufferPostCaption
        value="New caption"
        disabled={false}
        edited
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByText("Edited")).toBeInTheDocument();
  });

  it("calls onChange when the user types", () => {
    const onChange = vi.fn();
    render(
      <BufferPostCaption
        value=""
        disabled={false}
        edited={false}
        onChange={onChange}
      />,
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Caption" }), {
      target: { value: "Launch look" },
    });

    expect(onChange).toHaveBeenCalledWith("Launch look");
  });
});
