import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BufferPostPreview } from "@/features/image-reference/components/buffer-post-preview";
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

    expect(screen.getByRole("img", { name: "Generated image to post" })).toHaveAttribute(
      "src",
      front,
    );
    expect(screen.queryByText("2 images")).toBeNull();
    expect(screen.queryByRole("button", { name: "Show the next photo" })).toBeNull();
  });

  it("slides from the front photo to the back photo", () => {
    render(<BufferPostPreview imageUrls={[front, back]} />);

    const label = screen.getByText("2 images");
    const photo = screen.getByRole("img", { name: "Front photo to post" });

    expect(label).toBeInTheDocument();
    expect(photo.parentElement).not.toContainElement(label);
    expect(photo).toHaveAttribute("src", front);

    fireEvent.click(screen.getByRole("button", { name: "Show the next photo" }));

    expect(screen.getByRole("img", { name: "Back photo to post" })).toHaveAttribute(
      "src",
      back,
    );

    fireEvent.click(screen.getByRole("button", { name: "Show the previous photo" }));

    expect(screen.getByRole("img", { name: "Front photo to post" })).toBeInTheDocument();
  });

  it("accepts both photos for one Buffer post", () => {
    const parsed = queueBufferPostInputSchema.safeParse({
      caption: "Look 1",
      channelId: "channel-1",
      imageUrls: [front, back],
      mode: "queue",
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
      mode: "queue",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.imageKey).toBe(bufferPublishImageKey([front, back]));
      expect(parsed.data.channelIds).toEqual(["instagram", "twitter"]);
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

  it("marks an Instagram channel as a feed post", () => {
    expect(bufferPostMetadata("instagram")).toEqual({
      instagram: { type: "post", shouldShareToFeed: true },
    });
    expect(bufferPostMetadata("Instagram")).toEqual({
      instagram: { type: "post", shouldShareToFeed: true },
    });
    expect(bufferPostMetadata("linkedin")).toBeUndefined();
  });
});
