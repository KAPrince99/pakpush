import type { Product } from "@/features/products/types";

/**
 * Builds a qualitative description of the glasses to reinforce fidelity.
 *
 * Note: raw metric dimensions (mm), fit labels (e.g. "medium-large"), and
 * internal model names are intentionally NOT included. Image models cannot
 * scale to real-world measurements, and large numbers / "large fit" wording
 * bias them toward oversized glasses. Shape fidelity must come from the
 * reference image, not from text.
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

  return `Supporting detail (defer to the image if it differs): ${attributes.join(
    "; ",
  )}.`;
}

/**
 * Shared performance-eyewear fit language. Keeps the try-on and reference
 * studios consistent so glasses sit snug and sporty at eye level in both.
 *
 * Phrase as "correct the worn scale" (not "make smaller") — soft shrink
 * language pushes the model toward inventing a different, slimmer frame.
 */
export const SPORTS_EYEWEAR_FIT_SENTENCES = [
  "Fit them as performance sports eyewear worn snug to the face — close to the",
  "skin with a true wrap curve, not floating oversized lifestyle sunglasses.",
  "Keep the same chunky sports frame; only correct the worn scale:",
  "frame width matches the face at the temples with no overhang past the head;",
  "top edge sits just below the eyebrows with brows fully visible;",
  "bottom edge clears the cheekbones with a clear gap — do not rest on or cover",
  "the cheeks;",
  "lens height stays in the eye-socket band only, centered over the eyes;",
  "bridge centered and snug on the nose;",
  "temples follow the sides of the head closely.",
  "Judge the frame's true size from its shape, not its lens color — dark,",
  "mirrored, or tinted lenses are the same size as bright ones; never enlarge",
  "the frame just because the lenses look dark or blend into the black frame.",
  "The soft foam gasket around the lenses is thin padding, not extra lens area;",
  "keep it slim and never let it spread onto the cheeks.",
] as const;

/**
 * Explains the optional extra packshot sent for dark-lens variants: same
 * frame in a colorway where the lens/frame boundary is visible. Geometry
 * only — color must still come from the true product image.
 */
export function buildShapeReferenceSentence(imagePosition: string): string {
  return [
    `The ${imagePosition} image is the SAME frame in a different lens color,`,
    "included only because its bright lenses show the true lens and frame",
    "boundaries clearly. Use it to judge the frame's real size, lens area, and",
    "proportions on the face. Take all colors, tint, and mirror finish from the",
    "actual product image only — the worn glasses must match the product",
    "image's colorway at exactly the size and proportions this reference",
    "reveals.",
  ].join(" ");
}

/**
 * Builds the campaign-style try-on prompt. The provider sends two images in
 * order: [0] the model (person), [1] the product, and optionally
 * [2] a shape reference of the same frame in a high-contrast colorway.
 *
 * Priority: (1) exact product identity from the packshot, (2) realistic
 * on-face placement using facial landmarks. Soft "make them smaller" language
 * tends to make the model invent a different fashion frame instead.
 */
export function buildTryOnPrompt(
  product: Product,
  options: { hasShapeReference?: boolean } = {},
): string {
  const color = product.color.toLowerCase();

  return [
    "This is a virtual try-on. The first image is the model, a real person.",
    "The second image is the exact product to place on them: a pair of glasses",
    `with ${color} lenses.`,
    "Reproduce the glasses from the second image exactly — the same frame",
    "silhouette, thickness, wrap or curve, hinge area, lens shape, lens finish",
    "(including mirror or tint), and every design detail.",
    "Do not substitute a different pair. Do not redesign them into slim fashion",
    "glasses, thin metal frames, or a generic shape.",
    options.hasShapeReference ? buildShapeReferenceSentence("third") : "",
    buildProductDetailSentence(product),
    ...SPORTS_EYEWEAR_FIT_SENTENCES,
    "Keep the model's face, skin tone, hair, and identity unchanged.",
    "Use studio-quality lighting, sharp focus, and an editorial, photorealistic",
    "look comparable to a premium eyewear brand campaign — not an illustration,",
    "sticker, or flat overlay.",
  ]
    .filter(Boolean)
    .join(" ");
}
