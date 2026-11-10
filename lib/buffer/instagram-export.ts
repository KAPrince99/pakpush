import sharp from "sharp";

/** Instagram feed post aspect ratio (4:5). */
export const INSTAGRAM_FEED_WIDTH = 1080;
export const INSTAGRAM_FEED_HEIGHT = 1350;

/** Instagram story aspect ratio (9:16). */
export const INSTAGRAM_STORY_WIDTH = 1080;
export const INSTAGRAM_STORY_HEIGHT = 1920;

/** Warm ivory matching on-model studio cyclorama for non-matching contain pads. */
export const INSTAGRAM_PAD_COLOR = "#F5F0E8";

const RATIO_TOLERANCE = 0.02;

export type InstagramExportImage = {
  imageBuffer: Buffer;
  contentType: "image/jpeg";
};

/** @deprecated Prefer InstagramExportImage — same shape. */
export type InstagramFeedImage = InstagramExportImage;

function isNearRatio(width: number, height: number, targetRatio: number) {
  if (width <= 0 || height <= 0) {
    return false;
  }

  return Math.abs(width / height - targetRatio) <= RATIO_TOLERANCE;
}

export function isNearInstagramFeedRatio(width: number, height: number) {
  return isNearRatio(
    width,
    height,
    INSTAGRAM_FEED_WIDTH / INSTAGRAM_FEED_HEIGHT,
  );
}

export function isNearInstagramStoryRatio(width: number, height: number) {
  return isNearRatio(
    width,
    height,
    INSTAGRAM_STORY_WIDTH / INSTAGRAM_STORY_HEIGHT,
  );
}

async function toInstagramSizedImage(
  imageBuffer: Buffer,
  targetWidth: number,
  targetHeight: number,
): Promise<InstagramExportImage> {
  const rotated = sharp(imageBuffer, { failOn: "none" }).rotate();
  const meta = await rotated.metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  const near = isNearRatio(width, height, targetWidth / targetHeight);

  const pipeline = near
    ? rotated.resize(targetWidth, targetHeight, {
        fit: "fill",
      })
    : rotated.resize(targetWidth, targetHeight, {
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

/**
 * Prepare an image for Instagram feed.
 * Near-4:5 sources are resized to 1080×1350 (no crop/pad).
 * Other ratios use contain + ivory background (never cover).
 */
export async function toInstagramFeedImage(
  imageBuffer: Buffer,
): Promise<InstagramExportImage> {
  return toInstagramSizedImage(
    imageBuffer,
    INSTAGRAM_FEED_WIDTH,
    INSTAGRAM_FEED_HEIGHT,
  );
}

/**
 * Prepare an image for Instagram story.
 * Near-9:16 sources are resized to 1080×1920 (no crop/pad).
 * Other ratios use contain + ivory background (never cover).
 */
export async function toInstagramStoryImage(
  imageBuffer: Buffer,
): Promise<InstagramExportImage> {
  return toInstagramSizedImage(
    imageBuffer,
    INSTAGRAM_STORY_WIDTH,
    INSTAGRAM_STORY_HEIGHT,
  );
}

export async function toInstagramFeedImages(
  imageBuffers: readonly Buffer[],
): Promise<InstagramExportImage[]> {
  return Promise.all(imageBuffers.map((buffer) => toInstagramFeedImage(buffer)));
}

export async function toInstagramStoryImages(
  imageBuffers: readonly Buffer[],
): Promise<InstagramExportImage[]> {
  return Promise.all(
    imageBuffers.map((buffer) => toInstagramStoryImage(buffer)),
  );
}
