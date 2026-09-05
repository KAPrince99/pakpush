import type { Product } from "@/features/products/types";
import { isCustomProduct } from "@/features/products/catalog";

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
    "leave the frame from this photo. If the model's head is turned or in",
    "three-quarter view, the wrap and temple must still match this side photo —",
    "do not flatten the glasses into a front-facing fashion pair. Do not invent",
    "a different side profile. Front identity, lens color, and finish still come",
    "from the front product image.",
  ].join(" ");
}

/**
 * Supporting temple/ear view sent with a custom front upload. Geometry only —
 * do not copy lens color from this file.
 */
export function buildCustomSideAngleSentence(imagePosition: string): string {
  return [
    `The ${imagePosition} image is a side view of the glasses — temples, hinges,`,
    "and how the arms run back toward the ears. Copy that side profile: temple",
    "shape, thickness, how the arms leave the front, wrap, and how they sit by",
    "the ear. Do not invent a flat fashion side. Do not copy lens color, tint,",
    "or finish from this side photo. Front identity, color, and finish still",
    "come from the front product image.",
  ].join(" ");
}

/**
 * Second-pass garment match on an already-finished campaign photo.
 * Commercial styling language only — wardrobe-swap wording trips output
 * moderation on fashion references.
 */
export function buildClothingSecondPassPrompt(options?: {
  lockColorGrade?: boolean;
  conservative?: boolean;
}): string {
  if (options?.conservative) {
    return [
      "Commercial eyewear campaign retouch.",
      "The first image is the finished photo. The second image is a shirt",
      "product still. Match the shirt color, print, and fabric from the second",
      "image onto the first image. Keep the glasses, face, pose, and background",
      "the same.",
    options?.lockColorGrade
      ? "Keep the first image fully black and white. Do not introduce color."
      : "Keep the first image in full color. Do not convert it to black and white.",
    ]
      .filter(Boolean)
      .join(" ");
  }

  return [
    "Edit the first image. It is a finished commercial eyewear campaign photograph.",
    "The second image is a garment product still of a shirt, tank, or hoodie.",
    "Update only the upper garment in the first image to match the second image:",
    "same color, print, fabric, and cut. Ignore pants or extra clothing in the",
    "second image. Do not invent a different shirt.",
    "Keep the glasses, face, hair, pose, hands, lower outfit, jewelry,",
    "background, and crop the same.",
    options?.lockColorGrade
      ? "Keep the first image fully black and white. Do not introduce color."
      : "Keep the first image in full color. Do not convert it to black and white.",
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * Optional shirt photo. Identity and glasses stay locked.
 */
export function buildClothingSentence(imagePosition: string): string {
  return [
    `The ${imagePosition} image is a photo of a shirt, tank, or hoodie.`,
    "Prefer a flat lay or hanger. If that photo also shows pants, a person, or a",
    "full outfit, use only the upper garment and ignore everything else.",
    "Dress the model in that exact shirt: same color, print, neckline, fabric,",
    "and cut. Do not invent a different shirt. Do not substitute a similar top.",
    "Change only the shirt. Do not change pants, shorts, shoes, or accessories",
    "unless they are physically covered by the shirt. Keep the subject fully",
    "clothed for a commercial eyewear campaign. Do not restyle, recolor, or",
    "reshape the glasses to match the clothes. Glasses still come only from the",
    "product photos. Keep the model's identity, pose, and body unchanged except",
    "for the shirt.",
  ].join(" ");
}

const IMAGE_ORDINALS = [
  "first",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
] as const;

/**
 * Positions of optional product support images after the front packshot.
 * Try-on support starts at "third"; reference try-on starts at "fourth".
 */
export function productSupportImagePositions(
  options: {
    hasSideAngle?: boolean;
    hasClothing?: boolean;
    hasShapeReference?: boolean;
  },
  firstSupport: "third" | "fourth" = "third",
): { side?: string; clothing?: string; shape?: string } {
  let index = firstSupport === "third" ? 2 : 3;
  const positions: { side?: string; clothing?: string; shape?: string } = {};

  if (options.hasSideAngle) {
    positions.side = IMAGE_ORDINALS[index];
    index += 1;
  }

  if (options.hasClothing) {
    positions.clothing = IMAGE_ORDINALS[index];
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
  "eyewear. Sporty describes the fit and wearing position, not a redesign and",
  "not a larger pair. Wear the existing glasses with this exact on-face",
  "placement:",
  "top rim sits just below the eyebrows, following the brow curve — brows stay",
  "fully visible, no covering brow hair;",
  "bottom rim sits snug at the upper cheekbones with only a hairline gap — not",
  "floating with a large strip of cheek under the lenses, and not dropped low",
  "onto the cheeks;",
  "bridge high and firm on the nose, centered between the eyes;",
  "frame hugs the head with a true wrap; temples run straight back and disappear",
  "into the hair above the ears;",
  "from the front, hinges sit at the temples with no overhang past the sides of",
  "the head.",
  "This is a close, sealed sports fit — wrap and contact with the face, not",
  "oversized lifestyle or fashion sunglasses. The glasses must not look big on",
  "the face or dominate the portrait. Do not scale them up to look more athletic.",
  "Do not shrink or reshape the product to achieve the fit. Use the packshot's",
  "actual geometry and place it this way.",
] as const;

export const SIZE_RULE_SENTENCES = [
  "IMPORTANT SIZE RULE: determine the glasses' apparent size from the product",
  "packshot and from realistic facial placement. Keep them compact on the head —",
  "true to the packshot, never enlarged for drama or a 'campaign' look. Do not",
  "infer size from lens darkness, mirror finish, black frame color, or visual",
  "contrast. Dark or mirrored lenses are not larger than clear or bright lenses.",
  "The frame must keep the same proportions regardless of lens color. If unsure",
  "between slightly small and slightly big, choose slightly small — never big.",
] as const;

export const SKIN_REALISM_SENTENCES = [
  "SKIN must look like a real photograph of a real person — imperfect, textured,",
  "and human. Keep natural pores, fine lines, subtle uneven tone, peach fuzz,",
  "any visible stubble, blemishes, or marks from the model photo. The skin must",
  "NOT be airbrushed, smoothed, plasticized, waxed, or evened out. Deliberately",
  "preserve every imperfection. No CGI skin, no beauty-filter effect, no",
  "doll-like or illustration complexion. If anything, err toward more texture",
  "and imperfection, not less.",
] as const;

const FACE_PRESERVATION_SENTENCES = [
  "Keep the model's facial identity, facial structure, skin tone, hair,",
  "hairstyle, head shape, and natural proportions unchanged. Only add the",
  "referenced glasses naturally to the model. Do not reshape the face to make",
  "the glasses fit. Do not alter the model's eyes, nose, eyebrows, cheeks, jaw,",
  "or facial proportions.",
] as const;

const FACE_PRESERVATION_WITH_CLOTHING_SENTENCES = [
  "Keep the model's facial identity, facial structure, skin tone, hair,",
  "hairstyle, head shape, and natural proportions unchanged. Add the referenced",
  "glasses and dress the model in the uploaded top only. Do not reshape the",
  "face to make the glasses fit. Do not alter the model's eyes, nose, eyebrows,",
  "cheeks, jaw, or facial proportions.",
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
  "Create a photorealistic sports-eyewear campaign photograph. Use realistic",
  "studio/editorial lighting, sharp product detail, accurate lens reflections,",
  "realistic shadows, and photographic depth. It must look like a camera shot",
  "of a real person wearing the actual product — not a generated or retouched",
  "avatar. Do not make the glasses more luxurious, futuristic, aggressive,",
  "aerodynamic, fashionable, or premium than the reference product.",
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
 * optionally a side packshot, optional top photo, then optional shape reference.
 */
const CUSTOM_PLACEMENT_SENTENCES = [
  "Place the glasses naturally on the face using the front packshot for",
  "identity and the side photo for temples and how the arms sit by the ear.",
  "Do not enlarge them. Do not replace them with a different style of eyewear.",
] as const;

export function buildTryOnPrompt(
  product: Product,
  options: {
    hasShapeReference?: boolean;
    hasSideAngle?: boolean;
    hasClothing?: boolean;
  } = {},
): string {
  const custom = isCustomProduct(product);
  const color = product.color.toLowerCase();
  const support = productSupportImagePositions({
    hasSideAngle: options.hasSideAngle,
    hasClothing: options.hasClothing,
    hasShapeReference: options.hasShapeReference,
  });

  return [
    "This is a high-fidelity virtual try-on.",
    "The first image is the real person/model.",
    "The second image is the exact product that must be worn by the model,",
    "photographed from the front. This front product image is the source of",
    "truth for identity, color, lens treatment, and front geometry.",
    custom
      ? "Copy the uploaded glasses exactly for the front."
      : `The product has ${color} lenses.`,
    support.side
      ? custom
        ? buildCustomSideAngleSentence(support.side)
        : buildSideAngleSentence(support.side)
      : "",
    support.clothing ? buildClothingSentence(support.clothing) : "",
    support.shape ? buildShapeReferenceSentence(support.shape) : "",
    custom ? "" : buildProductDetailSentence(product),
    ...PRODUCT_FIDELITY_SENTENCES,
    ...(custom ? CUSTOM_PLACEMENT_SENTENCES : SPORTS_EYEWEAR_FIT_SENTENCES),
    ...SIZE_RULE_SENTENCES,
    ...(options.hasClothing
      ? FACE_PRESERVATION_WITH_CLOTHING_SENTENCES
      : FACE_PRESERVATION_SENTENCES),
    ...SKIN_REALISM_SENTENCES,
    ...CONTACT_OCCLUSION_SENTENCES,
    ...VISUAL_STYLE_SENTENCES,
    ...PRIORITY_ORDER_SENTENCES,
    options.hasClothing
      ? "Never sacrifice product identity to match the uploaded clothes. Glasses stay from the product photos even if they clash with the top."
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}
