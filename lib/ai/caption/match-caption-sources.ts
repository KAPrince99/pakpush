import { AppError } from "@/lib/errors";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";
import type { ImageReferenceGeneration } from "@/types/image-reference-generation";
import type { OnModelGeneration } from "@/types/on-model-generation";

export type CaptionImageSource =
  | { kind: "flat_lay"; generation: FlatLayGeneration }
  | { kind: "on_model"; generation: OnModelGeneration }
  | { kind: "image_reference"; generation: ImageReferenceGeneration };

const UNSUPPORTED_CAPTION_IMAGE_MESSAGE =
  "AI captions work with Flat Lay, On-Model, and Image Reference images. Remove unsupported images or pick a studio output.";

/**
 * Map each selected sheet URL to a studio generation.
 * Flat Lay / Image Reference match `output_url`; On-Model matches `output_url` or `output_back_url`.
 */
export function matchCaptionSourcesByImageUrls(input: {
  urls: readonly string[];
  flatLay: readonly FlatLayGeneration[];
  onModel: readonly OnModelGeneration[];
  imageReference?: readonly ImageReferenceGeneration[];
}): CaptionImageSource[] {
  const byUrl = new Map<string, CaptionImageSource>();

  for (const generation of input.flatLay) {
    if (generation.output_url) {
      byUrl.set(generation.output_url, { kind: "flat_lay", generation });
    }
  }

  for (const generation of input.onModel) {
    if (generation.output_url) {
      byUrl.set(generation.output_url, { kind: "on_model", generation });
    }
    if (generation.output_back_url) {
      byUrl.set(generation.output_back_url, { kind: "on_model", generation });
    }
  }

  for (const generation of input.imageReference ?? []) {
    if (generation.output_url) {
      byUrl.set(generation.output_url, {
        kind: "image_reference",
        generation,
      });
    }
  }

  const ordered: CaptionImageSource[] = [];
  for (const url of input.urls) {
    const source = byUrl.get(url);
    if (!source) {
      throw AppError.validation(UNSUPPORTED_CAPTION_IMAGE_MESSAGE);
    }
    ordered.push(source);
  }

  return ordered;
}

export { UNSUPPORTED_CAPTION_IMAGE_MESSAGE };
