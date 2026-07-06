import type { Product } from "@/features/products/types";

/**
 * Builds a qualitative description of the glasses to reinforce fidelity.
 *
 * Note: raw metric dimensions (mm) and internal model names are intentionally
 * NOT included. Image models cannot scale to real-world measurements, and
 * feeding large numbers tends to bias them toward oversized glasses. Shape
 * fidelity must come from the reference image, not from text.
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
 * order: [0] the model (person), [1] the product. The prompt must anchor the
 * product's exact identity, since fidelity is the product's north star.
 */
export function buildTryOnPrompt(product: Product): string {
  const color = product.color.toLowerCase();

  return [
    "This is a virtual try-on. The first image is the model, a real person.",
    "The second image is the exact product to place on them: a pair of glasses",
    `with ${color} lenses.`,
    "Copy the glasses from the second image exactly — reproduce the same frame",
    "shape, lens shape and tint, thickness, proportions, and every design detail.",
    "Do not substitute a different or generic pair, and do not redesign them.",
    buildProductDetailSentence(product),
    "Fit the glasses naturally on the model's face, sized in correct proportion",
    "to the face and eyes, resting properly on the nose bridge and over the ears.",
    "They must not look oversized or too small.",
    "Keep the model's face, skin tone, hair, and identity unchanged.",
    "Use studio-quality lighting, sharp focus, and an editorial, photorealistic",
    "look comparable to a premium eyewear brand campaign — not an illustration,",
    "sticker, or flat overlay.",
  ]
    .filter(Boolean)
    .join(" ");
}
