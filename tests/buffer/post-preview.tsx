import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BufferPostPreview } from "@/features/buffer/components/buffer-post-preview";
import {
  bufferImageAssets,
  bufferKeptEveryImage,
  bufferPostMetadata,
  bufferPublishImageKey,
} from "@/lib/buffer/image-assets";
import {
  bufferCreatePostResponseSchema,
  publishBufferPostInputSchema,
  queueBufferPostInputSchema,
} from "@/schemas/buffer/buffer.schema";

const front = "https://cdn.example.com/front.jpg";
const back = "https://cdn.example.com/back.jpg";

describe("Buffer post preview", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows one photo and hides the slider for a front-only post", () => {
    render(<BufferPostPreview imageUrls={[front]} />);

    const photo = screen.getByRole("img", { name: "Generated image to post" });
    fireEvent.load(photo);

    expect(photo).toHaveAttribute("src", front);
    expect(screen.queryByText("2 images")).toBeNull();
    expect(screen.queryByRole("button", { name: "Show the next photo" })).toBeNull();
  });

  it("shows a skeleton while the image is loading", () => {
    render(<BufferPostPreview imageUrls={[front]} />);

    expect(screen.getByRole("status", { name: "Loading image" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Generated image to post" })).toBeInTheDocument();
  });

  it("hides the skeleton after the image loads", () => {
    render(<BufferPostPreview imageUrls={[front]} />);

    fireEvent.load(screen.getByRole("img", { name: "Generated image to post" }));

    expect(screen.queryByRole("status", { name: "Loading image" })).toBeNull();
  });

  it("shows an error when the image fails to load", () => {
    render(<BufferPostPreview imageUrls={[front]} />);

    fireEvent.error(screen.getByRole("img", { name: "Generated image to post" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Image failed to load");
    expect(screen.queryByRole("status", { name: "Loading image" })).toBeNull();
  });

  it("resets loading when sliding to the next photo after an error", () => {
    render(<BufferPostPreview imageUrls={[front, back]} />);

    fireEvent.error(screen.getByRole("img", { name: "Front photo to post" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Image failed to load");

    fireEvent.click(screen.getByRole("button", { name: "Show the next photo" }));

    expect(screen.getByRole("status", { name: "Loading image" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("img", { name: "Back photo to post" })).toHaveAttribute(
      "src",
      back,
    );
  });

  it("slides from the front photo to the back photo", () => {
    render(<BufferPostPreview imageUrls={[front, back]} />);

    const label = screen.getByText("2 images");
    const photo = screen.getByRole("img", { name: "Front photo to post" });
    fireEvent.load(photo);

    expect(label).toBeInTheDocument();
    expect(photo.parentElement).not.toContainElement(label);
    expect(photo).toHaveAttribute("src", front);

    fireEvent.click(screen.getByRole("button", { name: "Show the next photo" }));

    const nextPhoto = screen.getByRole("img", { name: "Back photo to post" });
    fireEvent.load(nextPhoto);

    expect(nextPhoto).toHaveAttribute("src", back);

    fireEvent.click(screen.getByRole("button", { name: "Show the previous photo" }));
    fireEvent.load(screen.getByRole("img", { name: "Front photo to post" }));

    expect(screen.getByRole("img", { name: "Front photo to post" })).toBeInTheDocument();
  });

  it("calls onRemoveImage with the current index", () => {
    const onRemoveImage = vi.fn();
    render(<BufferPostPreview imageUrls={[front, back]} onRemoveImage={onRemoveImage} />);

    fireEvent.click(screen.getByRole("button", { name: /remove image/i }));

    expect(onRemoveImage).toHaveBeenCalledWith(0);
  });

  it("calls onRemoveImage with the visible slide index", () => {
    const onRemoveImage = vi.fn();
    render(<BufferPostPreview imageUrls={[front, back]} onRemoveImage={onRemoveImage} />);

    fireEvent.click(screen.getByRole("button", { name: "Show the next photo" }));
    fireEvent.click(screen.getByRole("button", { name: /remove image/i }));

    expect(onRemoveImage).toHaveBeenCalledWith(1);
  });

  it("keeps the remaining photo after the parent removes one", () => {
    const { rerender } = render(
      <BufferPostPreview imageUrls={[front, back]} onRemoveImage={vi.fn()} />,
    );

    rerender(<BufferPostPreview imageUrls={[back]} onRemoveImage={vi.fn()} />);
    fireEvent.load(screen.getByRole("img", { name: "Generated image to post" }));

    expect(screen.getByRole("img", { name: "Generated image to post" })).toHaveAttribute(
      "src",
      back,
    );
    expect(screen.queryByText("2 images")).toBeNull();
    expect(screen.queryByRole("button", { name: "Show the next photo" })).toBeNull();
  });

  it("shows an empty state when no images remain", () => {
    render(<BufferPostPreview imageUrls={[]} onRemoveImage={vi.fn()} />);

    expect(screen.getByText("No image selected")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /remove image/i })).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("calls onAddImage when Choose image is clicked while empty", () => {
    const onAddImage = vi.fn();
    render(
      <BufferPostPreview imageUrls={[]} onAddImage={onAddImage} canAddImage />,
    );

    expect(screen.getByText("No image selected")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /choose image/i }));

    expect(onAddImage).toHaveBeenCalled();
  });

  it("calls onAddImage when Add image is clicked", () => {
    const onAddImage = vi.fn();
    render(
      <BufferPostPreview
        imageUrls={[front]}
        onAddImage={onAddImage}
        canAddImage
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /add image/i }));

    expect(onAddImage).toHaveBeenCalled();
  });

  it("accepts both photos for one Buffer post", () => {
    const parsed = queueBufferPostInputSchema.safeParse({
      caption: "Look 1",
      channelId: "channel-1",
      imageUrls: [front, back],
      mode: "now",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.imageUrls).toEqual([front, back]);
    }
  });

  it("names the same photos in either order as one publish", () => {
    expect(bufferPublishImageKey([back, front])).toBe(bufferPublishImageKey([front, back]));

    const parsed = publishBufferPostInputSchema.safeParse({
      caption: "Look 1",
      channelIds: ["instagram", "twitter"],
      imageUrls: [back, front],
      mode: "now",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.imageKey).toBe(bufferPublishImageKey([front, back]));
      expect(parsed.data.channelIds).toEqual(["instagram", "twitter"]);
    }
  });

  it("scopes a single-channel publish image key to that channel", () => {
    const parsed = publishBufferPostInputSchema.safeParse({
      caption: "Look 1",
      channelIds: ["instagram"],
      imageUrls: [front, back],
      mode: "now",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.imageKey).toBe(
        bufferPublishImageKey([front, back], { channelId: "instagram" }),
      );
      expect(parsed.data.imageKey).not.toBe(bufferPublishImageKey([front, back]));
    }
  });

  it("gives Buffer one attachment for every photo", () => {
    const third = "https://cdn.example.com/detail.jpg";

    expect(bufferImageAssets([front, back, third])).toEqual([
      { image: { url: front } },
      { image: { url: back } },
      { image: { url: third } },
    ]);
    expect(bufferKeptEveryImage({ sent: 2, attached: 2 })).toBe(true);
    expect(bufferKeptEveryImage({ sent: 2, attached: 1 })).toBe(false);
  });

  it("accepts a queued post while photo ids are still empty", () => {
    const parsed = bufferCreatePostResponseSchema.safeParse({
      data: {
        createPost: {
          post: {
            id: "post-1",
            dueAt: null,
            assets: [{ id: null }, {}],
          },
        },
      },
    });

    expect(parsed.success).toBe(true);

    if (parsed.success && "post" in parsed.data.data.createPost) {
      expect(parsed.data.data.createPost.post.assets).toHaveLength(2);
      expect(
        bufferKeptEveryImage({
          sent: 2,
          attached: parsed.data.data.createPost.post.assets?.length ?? null,
        }),
      ).toBe(true);
    }
  });

  it("marks an Instagram channel as a feed post or story", () => {
    expect(bufferPostMetadata("instagram")).toEqual({
      instagram: { type: "post", shouldShareToFeed: true },
    });
    expect(bufferPostMetadata("Instagram")).toEqual({
      instagram: { type: "post", shouldShareToFeed: true },
    });
    expect(bufferPostMetadata("instagram", "story")).toEqual({
      instagram: { type: "story", shouldShareToFeed: false },
    });
    expect(bufferPostMetadata("linkedin")).toBeUndefined();
    expect(bufferPostMetadata("linkedin", "story")).toBeUndefined();
  });
});
