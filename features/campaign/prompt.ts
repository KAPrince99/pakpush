import type { Product } from "@/features/products/types";
import { isCustomProduct } from "@/features/products/catalog";

function buildRealDimensionsSentence(product: Product): string {
  const d = product.dimensions;

  if (!d) {
    return "";
  }

  return [
    "Real product dimensions:",
    `${d.frameWidthMm}mm frame width,`,
    `${d.frameHeightMm}mm frame height,`,
    `${d.bridgeWidthMm}mm bridge,`,
    `${d.templeLengthMm}mm temple length`,
    d.weightG ? `, approximately ${d.weightG}g` : "",
    ".",
  ].join(" ");
}

/**
 * Pass 1 — edit ONLY the original product packshot (top-diagonal).
 * Change lens color; never invent a new frame.
 */
export function buildCampaignLensRecolorPrompt(product: Product): string {
  const color = product.color.toLowerCase();

  return [
    "Edit this product photo.",
    "Keep the EXACT same glasses FRAME — silhouette, rim thickness, bridge,",
    "hinges, padding, temples, pose, camera angle, crop, and white background.",
    "Do not redesign, restyle, or invent a different frame.",
    `Change ONLY the lenses to ${color}`,
    product.lensDescription ? `(${product.lensDescription})` : "",
    ".",
    "Everything except lens color/finish must stay identical to the input.",
    buildRealDimensionsSentence(product),
  ]
    .filter(Boolean)
    .join(" ");
}

function buildCampaignCustomSceneCompositePrompt(
  userPrompt?: string | null,
): string {
  const trimmedUserPrompt = userPrompt?.trim();

  return [
    "Create one photorealistic campaign product photo.",
    "IMAGE 1 = the ORIGINAL PRODUCT. This is the only allowed glasses.",
    "Copy image 1 exactly — frame, lenses, color, tint, and proportions.",
    "Do not invent a new frame. Do not assume a brand, wrap, or sports",
    "geometry unless it is visible in image 1. Do not use the glasses from",
    "image 2.",
    "IMAGE 2 = campaign SCENE + POSE only (background, lighting, surface,",
    "composition, and how the glasses should be angled/posed in the scene).",
    "Delete the glasses that appear in image 2 completely.",
    "Place image 1’s exact glasses into image 2’s scene, matching image 2’s",
    "pose/angle (lean, contact points, temple open/folded, camera orbit).",
    "Keep image 2’s background, lighting, and shadows.",
    "Do not output a plain white packshot background.",
    "No face, no model, no lifestyle shot.",
    "Output: image 2’s scene and pose, wearing image 1’s exact glasses.",
    trimmedUserPrompt
      ? `User notes (keep image 1’s exact glasses): ${trimmedUserPrompt}`
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * Pass 2 — place the locked product (frame from top-diagonal) into the
 * campaign scene. Image 1 = product, Image 2 = scene/pose reference.
 */
export function buildCampaignSceneCompositePrompt(
  product: Product,
  userPrompt?: string | null,
): string {
  if (isCustomProduct(product)) {
    return buildCampaignCustomSceneCompositePrompt(userPrompt);
  }

  const color = product.color.toLowerCase();
  const trimmedUserPrompt = userPrompt?.trim();

  return [
    "Create one photorealistic campaign product photo.",
    "IMAGE 1 = the ORIGINAL PRODUCT. This is the only allowed glasses.",
    "Copy image 1’s FRAME exactly — that frame is the real product.",
    "Do not invent a new frame. Do not use the glasses frame from image 2.",
    "IMAGE 2 = campaign SCENE + POSE only (background, lighting, surface,",
    "composition, and how the glasses should be angled/posed in the scene).",
    "Delete the glasses that appear in image 2 completely.",
    "Place image 1’s exact glasses into image 2’s scene, matching image 2’s",
    "pose/angle (lean, contact points, temple open/folded, camera orbit).",
    "Keep image 2’s background, lighting, and shadows.",
    "Do not output a plain white packshot background.",
    `Lenses should remain ${color}`,
    product.lensDescription ? `(${product.lensDescription})` : "",
    ".",
    "No face, no model, no lifestyle shot.",
    buildRealDimensionsSentence(product),
    "Output: image 2’s scene and pose, wearing image 1’s exact product frame",
    `with ${color} lenses.`,
    trimmedUserPrompt
      ? `User notes (keep image 1’s exact frame): ${trimmedUserPrompt}`
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/** @deprecated Use the two-pass builders instead. */
export function buildCampaignProductPrompt(
  product: Product,
  userPrompt?: string | null,
): string {
  return buildCampaignSceneCompositePrompt(product, userPrompt);
}
