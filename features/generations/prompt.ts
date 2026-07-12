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
 * Builds the campaign-style try-on prompt. The provider sends two images in
 * order: [0] the model (person), [1] the product.
 *
 * Priority: (1) exact product identity from the packshot, (2) realistic
 * on-face placement using facial landmarks. Soft "make them smaller" language
 * tends to make the model invent a different fashion frame instead.
 */
export function buildTryOnPrompt(product: Product): string {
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
    buildProductDetailSentence(product),
    "Fit them as performance sports eyewear worn snug to the face — close to the",
    "skin with a true wrap curve, not floating oversized lifestyle sunglasses.",
    "Keep the same chunky sports frame; only correct the worn scale:",
    "frame width matches the face at the temples with no overhang past the head;",
    "top edge sits just below the eyebrows with brows fully visible;",
    "bottom edge clears the cheekbones with a clear gap — do not rest on or cover",
    "the cheeks;",
    "lens height stays in the eye-socket band only;",
    "bridge centered and snug on the nose;",
    "temples follow the sides of the head closely.",
    "Keep the model's face, skin tone, hair, and identity unchanged.",
    "Use studio-quality lighting, sharp focus, and an editorial, photorealistic",
    "look comparable to a premium eyewear brand campaign — not an illustration,",
    "sticker, or flat overlay.",
  ]
    .filter(Boolean)
    .join(" ");
}
