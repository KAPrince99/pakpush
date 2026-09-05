import type { Product } from "@/features/products/types";
import { isCustomProduct } from "@/features/products/catalog";
import {
  PRODUCT_FIDELITY_SENTENCES,
  SIZE_RULE_SENTENCES,
  SKIN_REALISM_SENTENCES,
  SPORTS_EYEWEAR_FIT_SENTENCES,
  buildCustomSideAngleSentence,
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
 * Optional top on a locked fashion reference. Replace the shirt only —
 * pose, pants, jewelry, scene, and color grade stay.
 */
function buildReferenceClothingSentence(
  imagePosition: string,
  lockGrayscale: boolean,
): string {
  return [
    `The ${imagePosition} image is a photo of a shirt, tank, or hoodie.`,
    "Prefer a flat lay or hanger. If that photo also shows pants, a person, or a",
    "full outfit, use only the upper garment and ignore everything else.",
    "Change the existing shirt on the locked first-image pose to match that",
    "exact garment: same color, print, neckline, fabric, and cut. Do not invent",
    "a different shirt. Do not substitute a similar top. Keep pants, shorts,",
    "shoes, jewelry, bags, and the rest of the outfit from the first image.",
    "Do not copy pants from the garment photo. Keep crop, head angle, hands,",
    "expression, background, lighting, and the first image's color grade.",
    lockGrayscale
      ? "The output must stay fully black and white."
      : "Keep full color. Do not convert the output to black and white.",
    "Keep the subject fully clothed for a commercial eyewear campaign. The new shirt must",
    "cover at least as much as the original outfit. Do not restyle, recolor, or",
    "reshape the glasses to match the shirt. Remove the original eyewear from",
    "the first image and wear only the packshot product.",
  ].join(" ");
}

/**
 * Reference try-on prompt. Images are sent in order:
 * [0] fashion reference scene, [1] model avatar, [2] product packshot,
 * optionally a side packshot, optional top photo, then optional shape reference.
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
    hasClothing?: boolean;
    lockGrayscale?: boolean;
  } = {},
): string {
  const custom = isCustomProduct(product);
  const color = product.color.toLowerCase();
  const trimmedUserPrompt = userPrompt?.trim();
  const lockGrayscale = Boolean(options.lockGrayscale);
  const colorLock = lockGrayscale
    ? [
        "The first image is fully black and white. The entire output must be fully",
        "black and white — no color in skin, hair, clothing, jewelry, background,",
        "frames, or lenses. Translate the product's lens treatment into grayscale",
        "(darkness, mirror, transparency). Do not introduce color from the avatar",
        "or product photos.",
      ]
    : [
        "The first image is in color. Keep the output in full color — skin, hair,",
        "clothing, background, frames, and lenses. Preserve the product's lens",
        "color from the packshot. Do not convert the photo to black and white or",
        "grayscale.",
      ];
  const support = productSupportImagePositions(
    {
      hasSideAngle: options.hasSideAngle,
      hasClothing: options.hasClothing,
      hasShapeReference: options.hasShapeReference,
    },
    "fourth",
  );

  const sceneLock = options.hasClothing
    ? [
        "Edit the first image. It is the locked fashion reference — treat it as the",
        "final photograph’s canvas. Preserve its exact composition: crop, camera",
        "distance, head angle, body pose, hand placement and finger positions,",
        "gaze direction, facial expression (including smile or mouth shape),",
        "pants and lower-body wardrobe, jewelry, background color and",
        "gradient, lighting direction, color grade, grain, and mood.",
        "Change only the shirt to match the garment photo. Keep the rest of the",
        "outfit. Keep the subject fully clothed; coverage must match or exceed the",
        "first image.",
      ]
    : [
        "Edit the first image. It is the locked fashion reference — treat it as the",
        "final photograph’s canvas. Preserve its exact composition: crop, camera",
        "distance, head angle, body pose, hand placement and finger positions,",
        "gaze direction, facial expression (including smile or mouth shape),",
        "clothing silhouette and fabric texture, neckline, background color and",
        "gradient, lighting direction, color grade, grain, and mood.",
      ];

  const identityLock = options.hasClothing
    ? [
        "The second image is the avatar identity only. Transfer that person’s face,",
        "hair, and likeness onto the subject already posed in the first image,",
        "rendered in the first image's color grade. Keep the first image’s pose,",
        "expression energy, pants, jewelry, accessories, and scene unchanged while",
        "swapping identity and changing the shirt.",
      ]
    : [
        "The second image is the avatar identity only. Transfer that person’s face,",
        "hair, and likeness onto the subject already posed in the first image,",
        "rendered in the first image's color grade. Keep the first image’s pose,",
        "expression energy, wardrobe on the body, and scene unchanged while swapping",
        "identity.",
      ];

  return [
    ...sceneLock,
    ...colorLock,
    "Do not rebuild a new studio shot. Do not restage the person. Do not change",
    "the pose to a hand-on-glasses or sunglasses-adjustment pose.",
    ...identityLock,
    "The third image is the exact product photographed from the front. It is the",
    custom
      ? "source of truth for identity, color, and front geometry. Copy those glasses exactly for the front."
      : `source of truth for identity, color, and front geometry (${color} lenses).`,
    "The first image may already show different eyewear. Completely remove those",
    "original glasses — every rim, lens, temple, and silhouette. Do not blend,",
    "slim, or keep any geometry from the first image's glasses. Replace them",
    custom
      ? "with only the packshot product at true packshot scale on the face — not enlarged. Do not substitute a different style of eyewear."
      : "with only the packshot product: the same tactical wrap, lens shape, rim thickness, flared hinge corners, and wrap curve, at true packshot scale on the face — not enlarged. Do not substitute fashion sunglasses, wayfarers, semi-rimless frames, or a slimmer shield to match the editorial photo.",
    "Composite those exact packshot glasses onto the avatar’s face in the locked",
    "scene.",
    support.side
      ? custom
        ? buildCustomSideAngleSentence(support.side)
        : buildSideAngleSentence(support.side)
      : "",
    support.clothing
      ? buildReferenceClothingSentence(support.clothing, lockGrayscale)
      : "",
    support.shape ? buildShapeReferenceSentence(support.shape) : "",
    custom ? "" : buildProductDetailSentence(product),
    ...PRODUCT_FIDELITY_SENTENCES,
    "Glasses placement must not break the locked pose: if a hand or fingers",
    "cover part of an eye in the reference, keep that hand exactly where it is;",
    "the glasses may be partially occluded by that hand. Never move the hand so",
    "it holds, touches, or adjusts the frames.",
    custom
      ? "Place the glasses using the front packshot for identity and the side photo for temples and ear contact."
      : "Apply this fit only after the scene, pose, and expression are locked:",
    ...(custom ? [] : SPORTS_EYEWEAR_FIT_SENTENCES),
    ...SIZE_RULE_SENTENCES,
    ...SKIN_REALISM_SENTENCES,
    options.hasClothing
      ? "Never sacrifice product identity or the locked pose to match the uploaded top."
      : "",
    "Output one photorealistic campaign photo that looks like the first image,",
    "with the second person’s identity, wearing the third image’s glasses, in the",
    lockGrayscale
      ? "first image's black-and-white grade."
      : "first image's full color — do not output black and white.",
    trimmedUserPrompt
      ? `User requested changes for this take (apply these while keeping the locked scene, pose, expression, avatar identity, and exact glasses): ${trimmedUserPrompt}`
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}
