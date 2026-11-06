import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BufferChannelAvatar } from "@/features/buffer/components/buffer-channel-avatar";
import { BufferPostCaption } from "@/features/buffer/components/buffer-post-caption";

describe("Buffer channel avatar", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows initials when avatar URL is missing", () => {
    const { container } = render(
      <BufferChannelAvatar name="Pak Studios" service="instagram" />,
    );

    expect(container.textContent).toContain("PS");
  });

  it("renders an image when avatar URL is present", () => {
    const { container } = render(
      <BufferChannelAvatar
        name="pak.studios"
        service="instagram"
        avatarUrl="https://cdn.example.com/avatar.jpg"
      />,
    );

    expect(container.querySelector("img")).toHaveAttribute(
      "src",
      "https://cdn.example.com/avatar.jpg",
    );
  });
});

describe("Buffer post caption channel header", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows platform and account name when a channel is provided", () => {
    render(
      <BufferPostCaption
        value="Hello"
        disabled={false}
        edited={false}
        channel={{
          name: "pak.studios",
          service: "instagram",
          avatar: null,
        }}
        onChange={() => undefined}
      />,
    );

    expect(screen.getByText("Instagram")).toBeInTheDocument();
    expect(screen.getByText("pak.studios")).toBeInTheDocument();
  });

  it("hides the channel header in shared mode", () => {
    render(
      <BufferPostCaption
        value="Hello"
        disabled={false}
        edited={false}
        onChange={() => undefined}
      />,
    );

    expect(screen.queryByText("Instagram")).not.toBeInTheDocument();
  });
});
