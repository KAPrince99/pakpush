import sharp from "sharp";

/** Instagram feed post aspect ratio (4:5). */
export const INSTAGRAM_FEED_WIDTH = 1080;
export const INSTAGRAM_FEED_HEIGHT = 1350;

/** Warm ivory matching on-model studio cyclorama for non-4:5 contain pads. */
export const INSTAGRAM_PAD_COLOR = "#F5F0E8";

const FOUR_FIVE_RATIO = INSTAGRAM_FEED_WIDTH / INSTAGRAM_FEED_HEIGHT;
const RATIO_TOLERANCE = 0.02;

export type InstagramFeedImage = {
  imageBuffer: Buffer;
  contentType: "image/jpeg";
};

export function isNearInstagramFeedRatio(width: number, height: number) {
  if (width <= 0 || height <= 0) {
    return false;
  }

  return Math.abs(width / height - FOUR_FIVE_RATIO) <= RATIO_TOLERANCE;
}

/**
 * Prepare an image for Instagram feed.
 * Near-4:5 sources are resized to 1080×1350 (no crop/pad).
 * Other ratios use contain + ivory background (never cover).
 */
export async function toInstagramFeedImage(
  imageBuffer: Buffer,
): Promise<InstagramFeedImage> {
  const rotated = sharp(imageBuffer, { failOn: "none" }).rotate();
  const meta = await rotated.metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;

  const pipeline = isNearInstagramFeedRatio(width, height)
    ? rotated.resize(INSTAGRAM_FEED_WIDTH, INSTAGRAM_FEED_HEIGHT, {
        fit: "fill",
      })
    : rotated.resize(INSTAGRAM_FEED_WIDTH, INSTAGRAM_FEED_HEIGHT, {
        fit: "contain",
        background: INSTAGRAM_PAD_COLOR,
      });

  const image = await pipeline.jpeg({ quality: 90, mozjpeg: true }).toBuffer();

  return {
    // Copy off sharp's wasm SharedArrayBuffer heap before upload/fetch.
    imageBuffer: Buffer.from(image),
    contentType: "image/jpeg",
  };
}

export async function toInstagramFeedImages(
  imageBuffers: readonly Buffer[],
): Promise<InstagramFeedImage[]> {
  return Promise.all(imageBuffers.map((buffer) => toInstagramFeedImage(buffer)));
}
