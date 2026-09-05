import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { AppError, logServerError } from "@/lib/errors";
import type { ImageInput } from "@/lib/ai/image-generation/types";

const PUBLIC_DIR = path.join(process.cwd(), "public");

/** Long-edge cap for people/style photos sent to OpenAI (keeps payload small). */
const DEFAULT_EDIT_MAX_EDGE = 1536;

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

export type ResolveImageOptions = {
  /**
   * Long-edge pixel cap. Omit to keep native size (product packshots).
   * Default for edit-ready photos: 1536.
   */
  maxEdge?: number;
  /** Prefer jpeg for multi-image requests to cut upload size. */
  format?: "jpeg" | "png";
  jpegQuality?: number;
};

/**
 * Normalizes any source (local public asset or remote URL, incl. AVIF) into a
 * buffer the OpenAI edits endpoint accepts (png/webp/jpg only).
 *
 * People / style photos are downscaled + jpeg-compressed by default so
 * multi-image model-gen requests do not blow the socket mid-upload.
 * Product packshots stay full-bleed PNG — shrinking them hurts SKU fidelity.
 */
export async function resolveImageInput(
  source: string,
  filename: string,
  options: ResolveImageOptions = {},
): Promise<ImageInput> {
  const format = options.format ?? "jpeg";
  const maxEdge = options.maxEdge ?? DEFAULT_EDIT_MAX_EDGE;
  const jpegQuality = options.jpegQuality ?? 85;

  try {
    const raw = await loadRawBytes(source);
    let pipeline = sharp(raw, { failOn: "none" })
      .rotate()
      .toColorspace("srgb")
      .withIccProfile("srgb");

    if (maxEdge > 0) {
      pipeline = pipeline.resize({
        width: maxEdge,
        height: maxEdge,
        fit: "inside",
        withoutEnlargement: true,
      });
    }

    if (format === "png") {
      const data = await pipeline.png().toBuffer();
      const pngName = filename.replace(/\.[^.]+$/, "") + ".png";

      return {
        data,
        contentType: "image/png",
        filename: pngName,
      };
    }

    const data = await pipeline.jpeg({ quality: jpegQuality, mozjpeg: true }).toBuffer();
    const jpegName = filename.replace(/\.[^.]+$/, "") + ".jpg";

    return {
      data,
      contentType: "image/jpeg",
      filename: jpegName,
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
  sideImageUrl?: string;
  clothingImageUrl?: string;
  shapeReferenceImageUrl?: string;
}): Promise<{
  modelImage: ImageInput;
  productImage: ImageInput;
  sideImage?: ImageInput;
  clothingImage?: ImageInput;
  shapeReferenceImage?: ImageInput;
}> {
  const [
    modelImage,
    productImage,
    sideImage,
    clothingImage,
    shapeReferenceImage,
  ] = await Promise.all([
    resolveImageInput(params.modelImageUrl, "model.jpg", {
      maxEdge: DEFAULT_EDIT_MAX_EDGE,
      format: "jpeg",
    }),
    // Keep packshots sharp and full-bleed — do not downscale for product fidelity.
    resolveImageInput(params.productImageUrl, "product.png", {
      maxEdge: 0,
      format: "png",
    }),
    params.sideImageUrl
      ? resolveImageInput(params.sideImageUrl, "product-side.png", {
          maxEdge: 0,
          format: "png",
        })
      : Promise.resolve(undefined),
    params.clothingImageUrl
      ? resolveImageInput(params.clothingImageUrl, "clothing.jpg", {
          maxEdge: DEFAULT_EDIT_MAX_EDGE,
          format: "jpeg",
        })
      : Promise.resolve(undefined),
    params.shapeReferenceImageUrl
      ? resolveImageInput(
          params.shapeReferenceImageUrl,
          "frame-shape-reference.png",
          { maxEdge: 0, format: "png" },
        )
      : Promise.resolve(undefined),
  ]);

  return {
    modelImage,
    productImage,
    sideImage,
    clothingImage,
    shapeReferenceImage,
  };
}

/**
 * True when the photo is grayscale (or so desaturated it should be treated as
 * B&W). Used so Reference only locks black-and-white when the still actually is.
 */
export async function isMostlyGrayscale(image: Buffer): Promise<boolean> {
  const { data, info } = await sharp(image, { failOn: "none" })
    .resize(64, 64, { fit: "inside" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  if (info.channels < 3) {
    return true;
  }

  let chromaSum = 0;
  const pixelCount = info.width * info.height;

  for (let i = 0; i < data.length; i += info.channels) {
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    chromaSum += Math.max(r, g, b) - Math.min(r, g, b);
  }

  return chromaSum / pixelCount < 8;
}
