import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { AppError, logServerError } from "@/lib/errors";
import type { ImageInput } from "@/lib/ai/image-generation/types";

const PUBLIC_DIR = path.join(process.cwd(), "public");

function isRemoteUrl(source: string): boolean {
  return source.startsWith("http://") || source.startsWith("https://");
}

async function loadRawBytes(source: string): Promise<Buffer> {
  if (isRemoteUrl(source)) {
    const response = await fetch(source);

    if (!response.ok) {
      throw new AppError("Unable to load source image.", "INTERNAL", 500);
    }

    return Buffer.from(await response.arrayBuffer());
  }

  const relativePath = source.startsWith("/") ? source.slice(1) : source;
  const filePath = path.join(PUBLIC_DIR, relativePath);

  return readFile(filePath);
}

/**
 * Normalizes any source (local public asset or remote URL, incl. AVIF) into a
 * PNG buffer the OpenAI edits endpoint accepts (png/webp/jpg only).
 *
 * Product packshots are kept full-bleed — shrinking/padding them weakens product
 * identity and causes the model to invent a different frame.
 */
export async function resolveImageInput(
  source: string,
  filename: string,
): Promise<ImageInput> {
  try {
    const raw = await loadRawBytes(source);
    const data = await sharp(raw).png().toBuffer();

    return {
      data,
      contentType: "image/png",
      filename,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    logServerError(error, "imageResolver.resolveImageInput");
    throw new AppError(
      "Unable to prepare image for generation.",
      "INTERNAL",
      500,
    );
  }
}

export async function resolveTryOnImages(params: {
  modelImageUrl: string;
  productImageUrl: string;
}): Promise<{ modelImage: ImageInput; productImage: ImageInput }> {
  const [modelImage, productImage] = await Promise.all([
    resolveImageInput(params.modelImageUrl, "model.png"),
    resolveImageInput(params.productImageUrl, "product.png"),
  ]);

  return { modelImage, productImage };
}
