import "server-only";

import {
  toInstagramFeedImage,
  toInstagramStoryImage,
} from "@/lib/buffer/instagram-export";
import type { BufferPublishFormat } from "@/lib/buffer/image-assets";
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
 * Build public Instagram-sized URLs for a Buffer publish operation.
 * Feed → 1080×1350; Story → 1080×1920. Masters stay untouched.
 */
export async function ensureInstagramExportImageUrls(input: {
  userId: string;
  operationId: string;
  imageUrls: readonly string[];
  format?: BufferPublishFormat;
}): Promise<string[]> {
  const format = input.format === "story" ? "story" : "post";

  try {
    const urls: string[] = [];

    for (const [index, sourceUrl] of input.imageUrls.entries()) {
      const source = await loadImageBuffer(sourceUrl);
      const exportImage =
        format === "story"
          ? await toInstagramStoryImage(source)
          : await toInstagramFeedImage(source);
      const uploaded = await uploadBufferInstagramExport(
        input.userId,
        input.operationId,
        index,
        exportImage.imageBuffer,
        { contentType: exportImage.contentType, format },
      );
      urls.push(uploaded.publicUrl);
    }

    return urls;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    logServerError(error, "instagramFeedImages.ensureInstagramExportImageUrls");
    throw new AppError(
      "Unable to prepare Instagram images.",
      "INTERNAL",
      500,
    );
  }
}

/** @deprecated Prefer ensureInstagramExportImageUrls — feed/post only. */
export async function ensureInstagramFeedImageUrls(input: {
  userId: string;
  operationId: string;
  imageUrls: readonly string[];
}): Promise<string[]> {
  return ensureInstagramExportImageUrls({ ...input, format: "post" });
}
