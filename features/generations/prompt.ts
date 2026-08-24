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

  return `Supporting detail (defer to the product image if it differs): ${attributes.join(
    "; ",
  )}.`;
}

/**
 * Optional extra packshot of the same frame in another colorway. Geometry
 * only — color must still come from the true product image.
 */
export function buildShapeReferenceSentence(imagePosition: string): string {
  return [
    `The ${imagePosition} image shows the same frame in another colorway only to`,
    "make the frame geometry and lens boundaries easier to see. Use it for",
    "geometry and proportions only. Do not copy its color, tint, or finish.",
  ].join(" ");
}

/**
 * Same SKU from the side. Temples, hinges, and wrap must come from this
 * photo — do not invent a side profile.
 */
export function buildSideAngleSentence(imagePosition: string): string {
  return [
    `The ${imagePosition} image is the SAME product photographed from the side.`,
    "Copy temple shape, temple thickness, hinge, wrap depth, and how the arms",
    "leave the frame from this photo. Do not invent a different side angle or",
    "side profile. Front identity, lens color, and finish still come from the",
    "front product image.",
  ].join(" ");
}

const IMAGE_ORDINALS = [
  "first",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
] as const;

/**
 * Positions of optional product support images after the front packshot.
 * Try-on support starts at "third"; reference try-on starts at "fourth".
 */
export function productSupportImagePositions(
  options: { hasSideAngle?: boolean; hasShapeReference?: boolean },
  firstSupport: "third" | "fourth" = "third",
): { side?: string; shape?: string } {
  let index = firstSupport === "third" ? 2 : 3;
  const positions: { side?: string; shape?: string } = {};

  if (options.hasSideAngle) {
    positions.side = IMAGE_ORDINALS[index];
    index += 1;
  }

  if (options.hasShapeReference) {
    positions.shape = IMAGE_ORDINALS[index];
  }

  return positions;
}

export const PRODUCT_FIDELITY_SENTENCES = [
  "PRODUCT FIDELITY is the highest priority. Reproduce the glasses from the",
  "product image exactly. Preserve: exact frame silhouette; exact lens shape",
  "and proportions; exact frame thickness; exact bridge shape; exact nose area;",
  "exact lens-to-frame relationship; exact wrap/curvature shown in the product;",
  "exact temple shape and position; exact hinge and structural details; exact",
  "lens color; exact lens tint, mirror effect, transparency, and reflections;",
  "every visible design feature. The glasses must remain recognizably the same",
  "physical product as the reference image. Do not redesign, simplify,",
  "modernize, slim down, enlarge, narrow, stretch, shorten, or reinterpret the",
  "glasses. Do not replace the product with generic sports sunglasses. Do not",
  "invent additional vents, shields, lenses, frame elements, rubber pieces, or",
  "aerodynamic features that are not present in the reference.",
] as const;

export const SPORTS_EYEWEAR_FIT_SENTENCES = [
  "SPORTS-EYEWEAR FIT is second priority. The product is performance/sports",
  "eyewear. Sporty describes the fit and wearing position, not a redesign of",
  "the product. Wear the existing glasses with this exact on-face placement:",
  "top rim sits just below the eyebrows, following the brow curve — brows stay",
  "fully visible, no covering brow hair;",
  "bottom rim sits snug at the upper cheekbones with only a hairline gap — not",
  "floating with a large strip of cheek under the lenses, and not dropped low",
  "onto the cheeks;",
  "bridge high and firm on the nose, centered between the eyes;",
  "frame hugs the head with a true wrap; temples run straight back and disappear",
  "into the hair above the ears;",
  "from the front, the pair covers the eye sockets fully, hinges at the temples,",
  "no big overhang past the skull.",
  "This is a close, sealed sports fit — close to the skin all around, not",
  "oversized lifestyle sunglasses and not a small pair sitting high with empty",
  "space under the lenses. Do not shrink or reshape the product to achieve the",
  "fit. Use the reference product's actual geometry and place it this way.",
] as const;

export const SIZE_RULE_SENTENCES = [
  "IMPORTANT SIZE RULE: determine the glasses' apparent size from the product",
  "reference itself and from realistic facial placement. Do not infer size from",
  "lens darkness, mirror finish, black frame color, or visual contrast. Dark or",
  "mirrored lenses are not larger than clear or bright lenses. The frame must",
  "maintain the same proportions regardless of lens color.",
] as const;

const FACE_PRESERVATION_SENTENCES = [
  "Keep the model's facial identity, facial structure, skin tone, hair,",
  "hairstyle, head shape, and natural proportions unchanged. Only add the",
  "referenced glasses naturally to the model. Do not reshape the face to make",
  "the glasses fit. Do not alter the model's eyes, nose, eyebrows, cheeks, jaw,",
  "or facial proportions.",
] as const;

const CONTACT_OCCLUSION_SENTENCES = [
  "The glasses must physically interact with the face realistically. The bridge",
  "sits high and firm on the nose. The lenses stay in front of the eyes. The",
  "bottom rim nearly meets the upper cheekbones. The wrap occludes the outer",
  "eye corners the way real sports glasses do. Temples disappear into the hair",
  "above the ears. Maintain realistic depth, perspective, shadows, reflections,",
  "and contact. The glasses must not look pasted on, floating, or like a flat",
  "overlay.",
] as const;

const VISUAL_STYLE_SENTENCES = [
  "Create a premium photorealistic sports-eyewear campaign image. Use realistic",
  "studio/editorial lighting, natural skin rendering, sharp product detail,",
  "accurate lens reflections, realistic shadows, and high-quality photographic",
  "depth. The final image should look like a professionally photographed model",
  "wearing the actual referenced product. Do not make the glasses more luxurious,",
  "futuristic, aggressive, aerodynamic, fashionable, or premium than the",
  "reference product.",
] as const;

const PRIORITY_ORDER_SENTENCES = [
  "When instructions conflict, follow this order: (1) exact product identity",
  "and geometry from the product image; (2) accurate color, lens treatment, and",
  "visible product details; (3) realistic facial placement and physical fit;",
  "(4) sports/performance-eyewear appearance through natural fit and posture;",
  "(5) campaign lighting and photography style. Never sacrifice product identity",
  "to make the glasses look sportier. Never redesign the product in order to",
  "achieve a sporty appearance. The reference product is the source of truth.",
] as const;

/**
 * High-fidelity sports eyewear try-on. Images: [0] model, [1] front packshot,
 * optionally a side packshot of the same SKU, then optional shape reference.
 */
export function buildTryOnPrompt(
  product: Product,
  options: {
    hasShapeReference?: boolean;
    hasSideAngle?: boolean;
  } = {},
): string {
  const color = product.color.toLowerCase();
  const support = productSupportImagePositions({
    hasSideAngle: options.hasSideAngle,
    hasShapeReference: options.hasShapeReference,
  });

  return [
    "This is a high-fidelity virtual try-on.",
    "The first image is the real person/model.",
    "The second image is the exact product that must be worn by the model,",
    "photographed from the front. This front product image is the source of",
    "truth for identity, color, lens treatment, and front geometry.",
    `The product has ${color} lenses.`,
    support.side ? buildSideAngleSentence(support.side) : "",
    support.shape ? buildShapeReferenceSentence(support.shape) : "",
    buildProductDetailSentence(product),
    ...PRODUCT_FIDELITY_SENTENCES,
    ...SPORTS_EYEWEAR_FIT_SENTENCES,
    ...SIZE_RULE_SENTENCES,
    ...FACE_PRESERVATION_SENTENCES,
    ...CONTACT_OCCLUSION_SENTENCES,
    ...VISUAL_STYLE_SENTENCES,
    ...PRIORITY_ORDER_SENTENCES,
  ]
    .filter(Boolean)
    .join(" ");
}
