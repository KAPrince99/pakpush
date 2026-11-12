import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BufferPostCaption } from "@/features/buffer/components/buffer-post-caption";
import { BUFFER_CAPTION_MAX_LENGTH } from "@/lib/buffer/caption";

describe("Buffer post caption", () => {
  afterEach(() => {
    cleanup();
  });

  it("keeps shared-mode caption with Post only", () => {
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
    expect(screen.queryByRole("button", { name: "Story" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reel" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add emoji" })).toBeInTheDocument();
    expect(screen.queryByText("Caption", { selector: "p" })).not.toBeInTheDocument();
  });

  it("shows Story only when customising an Instagram channel", () => {
    const onFormatChange = vi.fn();

    render(
      <BufferPostCaption
        value=""
        format="post"
        disabled={false}
        edited={false}
        channel={{ name: "shop", service: "instagram" }}
        onChange={vi.fn()}
        onFormatChange={onFormatChange}
      />,
    );

    expect(screen.getByRole("button", { name: "Story" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Story" }));
    expect(onFormatChange).toHaveBeenCalledWith("story");
  });

  it("hides Story for non-Instagram customise channels", () => {
    render(
      <BufferPostCaption
        value=""
        format="post"
        disabled={false}
        edited={false}
        channel={{ name: "shop", service: "twitter" }}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Post" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Story" })).not.toBeInTheDocument();
  });

  it("resets Story to Post when Story is not allowed", () => {
    const onFormatChange = vi.fn();

    render(
      <BufferPostCaption
        value=""
        format="story"
        disabled={false}
        edited={false}
        channel={{ name: "shop", service: "facebook" }}
        onChange={vi.fn()}
        onFormatChange={onFormatChange}
      />,
    );

    expect(onFormatChange).toHaveBeenCalledWith("post");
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

  it("places AI Caption (1 credit) on the far right of the Post/Story row", () => {
    const onGenerate = vi.fn();

    render(
      <BufferPostCaption
        value=""
        disabled={false}
        edited={false}
        canGenerate
        onGenerate={onGenerate}
        onChange={vi.fn()}
      />,
    );

    const generate = screen.getByRole("button", {
      name: "AI Caption (1 credit)",
    });
    expect(generate).toBeEnabled();
    fireEvent.click(generate);
    expect(onGenerate).toHaveBeenCalledTimes(1);
  });

  it("disables AI Caption while generating and shows the spinner", () => {
    render(
      <BufferPostCaption
        value=""
        disabled={false}
        edited={false}
        canGenerate
        generating
        onGenerate={vi.fn()}
        onChange={vi.fn()}
      />,
    );

    const button = screen.getByRole("button", {
      name: "AI Caption (1 credit)",
    });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("keeps AI Caption label when a caption already exists", () => {
    const onGenerate = vi.fn();

    render(
      <BufferPostCaption
        value="First caption"
        disabled={false}
        edited={false}
        canGenerate
        onGenerate={onGenerate}
        onChange={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "AI Caption (1 credit)" }),
    );
    expect(onGenerate).toHaveBeenCalledTimes(1);
  });

  it("confirms before replacing a manually edited caption", () => {
    const onGenerate = vi.fn();

    render(
      <BufferPostCaption
        value="My edited caption"
        disabled={false}
        edited
        canGenerate
        onGenerate={onGenerate}
        onChange={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "AI Caption (1 credit)" }),
    );
    expect(onGenerate).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByText(/AI Caption will replace it with a new version \(1 credit\)/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Replace" }));
    expect(onGenerate).toHaveBeenCalledTimes(1);
  });
});
