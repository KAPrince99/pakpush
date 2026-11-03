import "server-only";

import { toInstagramFeedImage } from "@/lib/buffer/instagram-export";
import { AppError, logServerError } from "@/lib/errors";
import { uploadBufferInstagramExport } from "@/services/storage";

async function loadImageBuffer(url: string): Promise<Buffer> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new AppError("Unable to load image for Instagram export.", "INTERNAL", 500);
  }

  return Buffer.from(await response.arrayBuffer());
}

/**
 * Build public 4:5 Instagram feed URLs for a Buffer publish operation.
 * Masters stay untouched; variants are uploaded under buffer/{user}/{op}/ig/.
 */
export async function ensureInstagramFeedImageUrls(input: {
  userId: string;
  operationId: string;
  imageUrls: readonly string[];
}): Promise<string[]> {
  try {
    const urls: string[] = [];

    for (const [index, sourceUrl] of input.imageUrls.entries()) {
      const source = await loadImageBuffer(sourceUrl);
      const feedImage = await toInstagramFeedImage(source);
      const uploaded = await uploadBufferInstagramExport(
        input.userId,
        input.operationId,
        index,
        feedImage.imageBuffer,
        { contentType: feedImage.contentType },
      );
      urls.push(uploaded.publicUrl);
    }

    return urls;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    logServerError(error, "instagramFeedImages.ensureInstagramFeedImageUrls");
    throw new AppError(
      "Unable to prepare Instagram feed images.",
      "INTERNAL",
      500,
    );
  }
}
