import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  INSTAGRAM_FEED_HEIGHT,
  INSTAGRAM_FEED_WIDTH,
  INSTAGRAM_PAD_COLOR,
  INSTAGRAM_STORY_HEIGHT,
  INSTAGRAM_STORY_WIDTH,
  isNearInstagramFeedRatio,
  isNearInstagramStoryRatio,
  toInstagramFeedImage,
  toInstagramFeedImages,
  toInstagramStoryImage,
} from "@/lib/buffer/instagram-export";

async function solidJpeg(
  width: number,
  height: number,
  color: { r: number; g: number; b: number },
) {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: color,
    },
  })
    .jpeg()
    .toBuffer();
}

describe("isNearInstagramFeedRatio", () => {
  it("treats 1024x1280 as Instagram 4:5", () => {
    expect(isNearInstagramFeedRatio(1024, 1280)).toBe(true);
    expect(isNearInstagramFeedRatio(1080, 1350)).toBe(true);
    expect(isNearInstagramFeedRatio(1024, 1536)).toBe(false);
  });
});

describe("isNearInstagramStoryRatio", () => {
  it("treats 1080x1920 as Instagram 9:16", () => {
    expect(isNearInstagramStoryRatio(1080, 1920)).toBe(true);
    expect(isNearInstagramStoryRatio(540, 960)).toBe(true);
    expect(isNearInstagramStoryRatio(1024, 1280)).toBe(false);
  });
});

describe("toInstagramFeedImage", () => {
  it("resizes a 4:5 image to 1080x1350 without ivory side bars", async () => {
    const source = await solidJpeg(1024, 1280, { r: 20, g: 40, b: 60 });
    const result = await toInstagramFeedImage(source);
    const meta = await sharp(result.imageBuffer).metadata();

    expect(result.contentType).toBe("image/jpeg");
    expect(meta.width).toBe(INSTAGRAM_FEED_WIDTH);
    expect(meta.height).toBe(INSTAGRAM_FEED_HEIGHT);

    const { data, info } = await sharp(result.imageBuffer)
      .raw()
      .toBuffer({ resolveWithObject: true });

    const sample = (x: number, y: number) => {
      const index = (y * info.width + x) * info.channels;
      return [data[index]!, data[index + 1]!, data[index + 2]!] as const;
    };

    const midY = Math.floor(INSTAGRAM_FEED_HEIGHT / 2);
    expect(sample(0, midY)[0]).toBeLessThan(40);
    expect(sample(INSTAGRAM_FEED_WIDTH - 1, midY)[0]).toBeLessThan(40);
  });

  it("contains a 2:3 image with ivory side padding", async () => {
    const source = await solidJpeg(1024, 1536, { r: 20, g: 40, b: 60 });
    const result = await toInstagramFeedImage(source);
    const meta = await sharp(result.imageBuffer).metadata();

    expect(meta.width).toBe(INSTAGRAM_FEED_WIDTH);
    expect(meta.height).toBe(INSTAGRAM_FEED_HEIGHT);

    const { data, info } = await sharp(result.imageBuffer)
      .raw()
      .toBuffer({ resolveWithObject: true });

    const sample = (x: number, y: number) => {
      const index = (y * info.width + x) * info.channels;
      return [data[index]!, data[index + 1]!, data[index + 2]!] as const;
    };

    const [padR, padG, padB] = sample(0, Math.floor(INSTAGRAM_FEED_HEIGHT / 2));
    // JPEG encode of #F5F0E8 (245, 240, 232) can drift by a few levels.
    expect(padR).toBeGreaterThan(230);
    expect(padG).toBeGreaterThan(225);
    expect(padB).toBeGreaterThan(215);
    expect(padR).toBeLessThan(255);
    expect(INSTAGRAM_PAD_COLOR).toBe("#F5F0E8");

    const [centerR] = sample(
      Math.floor(INSTAGRAM_FEED_WIDTH / 2),
      Math.floor(INSTAGRAM_FEED_HEIGHT / 2),
    );
    expect(centerR).toBeLessThan(40);
  });

  it("transforms multiple images for front and back outputs", async () => {
    const buffers = await Promise.all([
      solidJpeg(1024, 1280, { r: 10, g: 10, b: 10 }),
      solidJpeg(1024, 1280, { r: 30, g: 30, b: 30 }),
    ]);

    const results = await toInstagramFeedImages(buffers);

    expect(results).toHaveLength(2);
    for (const result of results) {
      const meta = await sharp(result.imageBuffer).metadata();
      expect(meta.width).toBe(INSTAGRAM_FEED_WIDTH);
      expect(meta.height).toBe(INSTAGRAM_FEED_HEIGHT);
    }
  });
});

describe("toInstagramStoryImage", () => {
  it("resizes a 9:16 image to 1080x1920 without ivory bars", async () => {
    const source = await solidJpeg(540, 960, { r: 20, g: 40, b: 60 });
    const result = await toInstagramStoryImage(source);
    const meta = await sharp(result.imageBuffer).metadata();

    expect(result.contentType).toBe("image/jpeg");
    expect(meta.width).toBe(INSTAGRAM_STORY_WIDTH);
    expect(meta.height).toBe(INSTAGRAM_STORY_HEIGHT);
  });

  it("contains a 4:5 image with ivory top/bottom padding for stories", async () => {
    const source = await solidJpeg(1024, 1280, { r: 20, g: 40, b: 60 });
    const result = await toInstagramStoryImage(source);
    const meta = await sharp(result.imageBuffer).metadata();

    expect(meta.width).toBe(INSTAGRAM_STORY_WIDTH);
    expect(meta.height).toBe(INSTAGRAM_STORY_HEIGHT);

    const { data, info } = await sharp(result.imageBuffer)
      .raw()
      .toBuffer({ resolveWithObject: true });

    const sample = (x: number, y: number) => {
      const index = (y * info.width + x) * info.channels;
      return [data[index]!, data[index + 1]!, data[index + 2]!] as const;
    };

    // 4:5 into 9:16 letterboxes top/bottom, not the sides.
    const [padR] = sample(Math.floor(INSTAGRAM_STORY_WIDTH / 2), 0);
    expect(padR).toBeGreaterThan(230);

    const [centerR] = sample(
      Math.floor(INSTAGRAM_STORY_WIDTH / 2),
      Math.floor(INSTAGRAM_STORY_HEIGHT / 2),
    );
    expect(centerR).toBeLessThan(40);
  });
});
