import sharp from "sharp";

/** Instagram feed post aspect ratio (4:5). */
export const INSTAGRAM_FEED_WIDTH = 1080;
export const INSTAGRAM_FEED_HEIGHT = 1350;

export type InstagramFeedImage = {
  imageBuffer: Buffer;
  contentType: "image/jpeg";
};

/**
 * Fit an image inside Instagram's 4:5 feed frame with white padding.
 * Shrinks without cropping so head/shoes stay visible.
 */
export async function toInstagramFeedImage(
  imageBuffer: Buffer,
): Promise<InstagramFeedImage> {
  const fitted = await sharp(imageBuffer, { failOn: "none" })
    .rotate()
    .resize(INSTAGRAM_FEED_WIDTH, INSTAGRAM_FEED_HEIGHT, {
      fit: "inside",
      withoutEnlargement: false,
    })
    .toBuffer();

  const image = await sharp({
    create: {
      width: INSTAGRAM_FEED_WIDTH,
      height: INSTAGRAM_FEED_HEIGHT,
      channels: 3,
      background: { r: 255, g: 255, b: 255 },
    },
  })
    .composite([{ input: fitted, gravity: "centre" }])
    .jpeg({ quality: 90, mozjpeg: true })
    .toBuffer();

  return {
    imageBuffer: image,
    contentType: "image/jpeg",
  };
}

export async function toInstagramFeedImages(
  imageBuffers: readonly Buffer[],
): Promise<InstagramFeedImage[]> {
  return Promise.all(imageBuffers.map((buffer) => toInstagramFeedImage(buffer)));
}
