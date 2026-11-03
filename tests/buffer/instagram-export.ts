import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  INSTAGRAM_FEED_HEIGHT,
  INSTAGRAM_FEED_WIDTH,
  toInstagramFeedImage,
  toInstagramFeedImages,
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

describe("toInstagramFeedImage", () => {
  it("fits a 2:3 image into a 4:5 canvas with white side margins", async () => {
    const source = await solidJpeg(1024, 1536, { r: 20, g: 40, b: 60 });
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

    // Fitted height fills the canvas; leftover width is white padding.
    expect(sample(0, Math.floor(INSTAGRAM_FEED_HEIGHT / 2))).toEqual([
      255, 255, 255,
    ]);
    expect(
      sample(INSTAGRAM_FEED_WIDTH - 1, Math.floor(INSTAGRAM_FEED_HEIGHT / 2)),
    ).toEqual([255, 255, 255]);

    const [centerR] = sample(
      Math.floor(INSTAGRAM_FEED_WIDTH / 2),
      Math.floor(INSTAGRAM_FEED_HEIGHT / 2),
    );
    expect(centerR).toBeLessThan(40);
  });

  it("transforms multiple images for front and back outputs", async () => {
    const buffers = await Promise.all([
      solidJpeg(1024, 1536, { r: 10, g: 10, b: 10 }),
      solidJpeg(1024, 1536, { r: 30, g: 30, b: 30 }),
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
