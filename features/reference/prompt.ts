import type { Product } from "@/features/products/types";
import {
  PRODUCT_FIDELITY_SENTENCES,
  SIZE_RULE_SENTENCES,
  SPORTS_EYEWEAR_FIT_SENTENCES,
  buildShapeReferenceSentence,
  buildSideAngleSentence,
  productSupportImagePositions,
} from "@/features/generations/prompt";

/**
 * Builds a qualitative description of the glasses to reinforce fidelity.
 * Same constraints as try-on: no mm metrics or oversized-fit language.
 */
function buildProductDetailSentence(product: Product): string {
  const attributes: string[] = [];

  if (product.frameShape) {
    attributes.push(`${product.frameShape} frame shape`);
  }
  if (product.frameMaterial) {
    attributes.push(`${product.frameMaterial} frame`);
  }
  if (product.lensDescription) {
    attributes.push(product.lensDescription);
  }
  if (product.details) {
    attributes.push(product.details);
  }

  if (attributes.length === 0) {
    return "";
  }

  return `Supporting detail (defer to the product image if it differs): ${attributes.join(
    "; ",
  )}.`;
}

/**
 * Reference try-on prompt. Images are sent in order:
 * [0] fashion reference scene, [1] model avatar, [2] product packshot,
 * optionally a side packshot of the same SKU, then optional shape reference.
 *
 * Priority: scene lock first, avatar identity second, exact glasses third.
 * Over-emphasizing glasses fit tends to invent a new portrait pose.
 */
export function buildReferenceTryOnPrompt(
  product: Product,
  userPrompt?: string | null,
  options: {
    hasShapeReference?: boolean;
    hasSideAngle?: boolean;
  } = {},
): string {
  const color = product.color.toLowerCase();
  const trimmedUserPrompt = userPrompt?.trim();
  const support = productSupportImagePositions(
    {
      hasSideAngle: options.hasSideAngle,
      hasShapeReference: options.hasShapeReference,
    },
    "fourth",
  );

  return [
    "Edit the first image. It is the locked fashion reference — treat it as the",
    "final photograph’s canvas. Preserve its exact composition: crop, camera",
    "distance, head angle, body pose, hand placement and finger positions,",
    "gaze direction, facial expression (including smile or mouth shape),",
    "clothing silhouette and fabric texture, neckline, background color and",
    "gradient, lighting direction, color grade, grain, and mood.",
    "Match the first image's color mode exactly. If the first image is fully",
    "black and white or grayscale, the entire output must be fully black and",
    "white — no color in skin, hair, clothing, jewelry, background, frames, or",
    "lenses. Translate the product's lens treatment into that grayscale",
    "(darkness, mirror, transparency). Do not introduce color from the avatar or",
    "product photos.",
    "Do not rebuild a new studio shot. Do not restage the person. Do not change",
    "the pose to a hand-on-glasses or sunglasses-adjustment pose.",
    "The second image is the avatar identity only. Transfer that person’s face,",
    "hair, and likeness onto the subject already posed in the first image,",
    "rendered in the first image's color grade. Keep the first image’s pose,",
    "expression energy, wardrobe on the body, and scene unchanged while swapping",
    "identity.",
    "The third image is the exact product photographed from the front. It is the",
    `source of truth for identity, color, and front geometry (${color} lenses).`,
    "Composite those exact glasses onto the avatar’s face in the locked scene.",
    support.side ? buildSideAngleSentence(support.side) : "",
    support.shape ? buildShapeReferenceSentence(support.shape) : "",
    buildProductDetailSentence(product),
    ...PRODUCT_FIDELITY_SENTENCES,
    "Glasses placement must not break the locked pose: if a hand or fingers",
    "cover part of an eye in the reference, keep that hand exactly where it is;",
    "the glasses may be partially occluded by that hand. Never move the hand so",
    "it holds, touches, or adjusts the frames.",
    "Apply this fit only after the scene, pose, and expression are locked:",
    ...SPORTS_EYEWEAR_FIT_SENTENCES,
    ...SIZE_RULE_SENTENCES,
    "Output one photorealistic campaign photo that looks like the first image,",
    "with the second person’s identity, wearing the third image’s glasses, in the",
    "first image's exact color grade (fully black and white if the first image is).",
    trimmedUserPrompt
      ? `User requested changes for this take (apply these while keeping the locked scene, pose, expression, avatar identity, and exact glasses): ${trimmedUserPrompt}`
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}
