import {
  matchCaptionSourcesByImageUrls,
  UNSUPPORTED_CAPTION_IMAGE_MESSAGE,
} from "@/services/captions/match-caption-sources";
import type { FlatLayGeneration } from "@/types/flat-lay-generation";

/**
 * Map selected image URLs to Flat Lay generations in sheet order.
 * Prefer matchCaptionSourcesByImageUrls for studio caption resolve.
 */
export function matchFlatLayGenerationsByOutputUrls(
  urls: readonly string[],
  generations: readonly FlatLayGeneration[],
): FlatLayGeneration[] {
  const sources = matchCaptionSourcesByImageUrls({
    urls,
    flatLay: generations,
    onModel: [],
    imageReference: [],
  });

  return sources.map((source) => {
    if (source.kind !== "flat_lay") {
      throw new Error(UNSUPPORTED_CAPTION_IMAGE_MESSAGE);
    }
    return source.generation;
  });
}
