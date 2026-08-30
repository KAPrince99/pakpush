export const CLOTHING_UPLOAD_HINT =
  "Best: shirt, tank, or hoodie on a flat lay or hanger, cropped to the top. Not a full outfit or pants. JPG, PNG, WebP, AVIF, or JFIF up to 10MB";

export const CLOTHING_STEP_DESCRIPTION =
  "Optional. Upload a shirt, tank, or hoodie — flat lay or hanger works best. Skip to keep their clothes. Full looks and pants-only photos will not be used.";

export const CLOTHING_NON_TOP_COPY =
  "Use a top only — a shirt, tank, or hoodie. Full outfits and pants-only photos will dress the model wrong.";

export const CLOTHING_CONFIRM_QUESTION = "Is this a top only?";

export const CLOTHING_CONFIRM_DETAIL =
  "We'll change only the shirt. Pants, shoes, and the rest of a full look are ignored. Flat lay or hanger photos work best.";

export const CLOTHING_CONFIRM_ACCEPT = "Use as a top";

export const CLOTHING_CONFIRM_REJECT = "Choose a different photo";

export const CLOTHING_CONFIRMED_HINT =
  "Using this as a top only. Anything below the waist in the photo is ignored.";

export const CLOTHING_CONFIRM_BEFORE_GENERATE =
  "Confirm this is a top only, or remove it, before generating.";

/**
 * Obvious non-tops from the filename — copy, not a vision classifier.
 * "dress shirt" is a top and is allowed.
 */
export function getRejectedClothingUploadMessage(
  fileName: string,
): string | null {
  const name = fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .toLowerCase();

  if (/\bdress\s*shirts?\b/.test(name)) {
    return null;
  }

  if (
    /\b(pants?|jeans?|trousers?|shorts|skirts?|dresses?|outfits?|jumpsuits?|rompers?|leggings?|full\s*body|lookbook)\b/.test(
      name,
    )
  ) {
    return CLOTHING_NON_TOP_COPY;
  }

  return null;
}
