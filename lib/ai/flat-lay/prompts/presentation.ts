import type { FlatLayClothingSubtype } from "@/features/flat-lay/constants";
import {
  DEFAULT_FLAT_LAY_BACKGROUND_PRESET,
  formatStudioGenerationNote,
  getStudioBackgroundPreset,
  getStudioBackgroundPromptPhrase,
} from "@/features/studio-shell/generation-options";
import type {
  FlatLayCompositionType,
  FlatLayDetectedProduct,
  FlatLayProductDetection,
} from "@/schemas/flat-lay/product-detection.schema";

const IMAGE_ORDINALS = ["first", "second", "third", "fourth"] as const;

/** Shared across every product: keep identity, always polish presentation. */
function buildSharedPolishInstructions(): string {
  return [
    "Do not copy a crooked, crumpled, wrinkled, messy, dull, or casually folded look from the reference.",
    "Restyle the product into a clean, smooth, polished premium catalog presentation while preserving exact product identity.",
    "The result must look attractive and professionally finished — neat, straightened, and commercially appealing — without changing color, silhouette, proportions, logos, labels, materials, hardware, or design details.",
  ].join(" ");
}

export function buildProductFidelityInstructions(
  detection: FlatLayProductDetection,
): string {
  return [
    `Transform the provided product image into a premium commercial product photograph of a ${detection.productType}.`,
    "Use the first image as the exact product reference. Preserve the exact product shown, including its original color, silhouette, proportions, materials, texture, stitching, hardware, closures, patterns, brand logos, labels, tags, printed or embroidered text, and all distinctive design details.",
    "Keep every logo, brand mark, label, and product text exactly as shown. Do not omit, blur, simplify, or rewrite them.",
    "If the reference includes a person, mannequin, hanger, props, packaging clutter, or a busy background, use only the product's appearance.",
    "Do not redesign, recolor, embellish, simplify, or invent details for the product.",
    buildSharedPolishInstructions(),
  ].join(" ");
}

function buildCombinedProductFidelityInstructions(
  products: FlatLayDetectedProduct[],
): string {
  const lines = products.map((product) => {
    const ordinal =
      IMAGE_ORDINALS[product.imageIndex] ?? `image ${product.imageIndex + 1}`;
    return `The ${ordinal} image is the exact reference for the ${product.productType}. Preserve that product's original color, silhouette, proportions, materials, texture, stitching, hardware, closures, patterns, brand logos, labels, tags, printed or embroidered text, and all distinctive design details. Keep every logo, brand mark, label, and product text exactly as shown. Do not omit, blur, simplify, rewrite, redesign, recolor, embellish, or invent details for this product.`;
  });

  return [
    "Create one premium commercial product photograph that includes every uploaded product in a single composition.",
    ...lines,
    "If any reference includes a person, mannequin, hanger, props, packaging clutter, or a busy background, use only each product's appearance.",
    "Do not copy crooked, crumpled, wrinkled, messy, or casually folded looks from any reference. Make every product look clean, smooth, polished, and catalog-attractive while keeping each product's exact identity.",
  ].join(" ");
}

function buildCombinedCompositionInstructions(
  products: FlatLayDetectedProduct[],
  compositionType: FlatLayCompositionType,
): string {
  const labels = products.map((product) => product.productType).join(", ");

  if (compositionType === "outfit") {
    return [
      `Create a coordinated editorial flat-lay composition featuring these garments together as a complete outfit: ${labels}.`,
      "Position the garments naturally as a matching set on one clean white surface so the full look reads clearly.",
      "Keep each garment fully visible, recognizable, well straightened, and true to its own cut and details. Do not merge garments into one piece or invent extra clothing.",
    ].join(" ");
  }

  return [
    `Create a clean multi-product catalog composition featuring these products together: ${labels}.`,
    "Arrange every product clearly in one frame with balanced spacing so each item is easy to examine.",
    "Do not force an outfit story unless the products are clearly meant to be worn together. Do not invent extra products or props.",
  ].join(" ");
}

function buildCombinedStudioInstructions(
  backgroundPreset?: string | null,
): string {
  const preset = getStudioBackgroundPreset(
    backgroundPreset,
    DEFAULT_FLAT_LAY_BACKGROUND_PRESET,
  );
  const phrase = getStudioBackgroundPromptPhrase(preset);
  const marginLine =
    preset === "white"
      ? "Keep equal white margins on all four sides. The left and right margins must match each other, and the top and bottom margins must match each other."
      : "Keep equal margins on all four sides. The left and right margins must match each other, and the top and bottom margins must match each other.";

  return [
    "Generate a portrait image with a 4:5 aspect ratio (1024×1280).",
    marginLine,
    `Use a ${phrase} studio background, soft even lighting, and subtle natural contact shadows under the products.`,
    "Remove the original backgrounds and any distracting objects. Do not add a person, mannequin, hanger, props, accessories, or any text, logo, or watermark that is not already on the products.",
    "Show every uploaded product fully in frame. The result must look like an authentic, polished, professionally photographed e-commerce product image.",
  ].join(" ");
}

export function buildCombinedFlatLayPrompt(
  products: FlatLayDetectedProduct[],
  compositionType: FlatLayCompositionType,
  options?: {
    generationNote?: string | null;
    backgroundPreset?: string | null;
  },
): string {
  const parts = [
    buildCombinedProductFidelityInstructions(products),
    buildCombinedCompositionInstructions(products, compositionType),
    buildCombinedStudioInstructions(options?.backgroundPreset),
  ];
  const note = formatStudioGenerationNote(options?.generationNote);
  if (note) {
    parts.push(note);
  }
  return parts.join(" ");
}

/** Shared by all clothing subtypes — same anti-crumple / pressed catalog bar as tops. */
function clothingSharedPresentation(): string {
  return [
    "Do not copy a crooked, crumpled, or casually folded pose from the reference. Restyle the garment into a standard catalog flat-lay pose.",
    "Make the garment look well straightened and pressed, with clean edges, a smooth polished finish, and minimal casual wrinkles, while keeping realistic fabric texture.",
    "Place the complete garment clearly centered in the frame at a medium product scale, about 55 percent of the frame height.",
    "Do not make the garment fill the frame or touch the edges. Leave clear breathing room on all sides so the product feels centered, not oversized.",
  ].join(" ");
}

function clothingTopsPose(): string {
  return [
    "Lay the front body panel flat, centered, and straight, with a straight horizontal hem and a neat collar.",
    "Extend both sleeves symmetrically out to the sides, angled slightly downward, with matching length and angle on left and right.",
    "Keep the sleeves straightened and open away from the torso. Do not tuck, fold, or curl the sleeves into the body.",
    "Smooth the front body panel over the inner sleeve edges so the sleeves emerge from under the front, like a classic e-commerce flat lay.",
    "Leave clear breathing room above the collar, below the hem, and beside both sleeve cuffs.",
  ].join(" ");
}

function clothingBottomsPose(): string {
  return [
    "Lay the waistband square and level across the top. Keep both legs parallel, open, and evenly shaped with matching length and angle.",
    "Show the complete waistband, fly or fastening, pockets, and both leg openings. Do not invent sleeves or an upper-body panel.",
    "Leave clear breathing room above the waistband, below the hems, and beside both outer edges.",
  ].join(" ");
}

function clothingDressesPose(): string {
  return [
    "Lay the dress front flat, centered, and straight, with a neat neckline and a clean hem.",
    "If sleeves are present, extend them symmetrically out to the sides, angled slightly downward, matching left and right. If sleeveless, keep the arm openings neat and empty.",
    "Leave clear breathing room above the neckline, below the hem, and on both sides.",
  ].join(" ");
}

function clothingOtherPose(): string {
  return [
    "Lay the garment flat, centered, and fully visible with clean edges and realistic fabric texture.",
    "Keep left and right sides balanced and symmetric wherever the garment has paired parts.",
  ].join(" ");
}

function getClothingPresentation(subtype: FlatLayClothingSubtype): string {
  const pose =
    subtype === "tops"
      ? clothingTopsPose()
      : subtype === "bottoms"
        ? clothingBottomsPose()
        : subtype === "dresses"
          ? clothingDressesPose()
          : clothingOtherPose();

  return [clothingSharedPresentation(), pose].join(" ");
}

const PRESENTATION_BY_CATEGORY: Record<
  Exclude<FlatLayProductDetection["category"], "clothing">,
  string
> = {
  shoes: [
    "Present the footwear as a clean, smooth, polished catalog product shot.",
    "Show the complete shoe or pair with sole, upper, laces or straps, and branding preserved.",
    "Use a natural sellable angle such as a slight three-quarter view unless the reference clearly shows a pair laid flat.",
    "Center the product at about 55 to 70 percent of the frame height with breathing room on all sides.",
  ].join(" "),
  bags: [
    "Present the bag upright at a suitable three-quarter catalog angle unless the reference is clearly a flat top-down view.",
    "Preserve handles, straps, stitching, hardware, zippers, and branding exactly.",
    "Show the complete bag, including straps, without cropping. Keep the silhouette neat and polished.",
    "Center the product at about 55 to 70 percent of the frame height with breathing room on all sides.",
  ].join(" "),
  jewelry: [
    "Present the jewelry as a clean macro-friendly catalog product shot on white.",
    "Preserve chain links, clasps, stones, metal finish, and tiny brand marks exactly.",
    "Keep the complete piece visible and neatly arranged without tangled clutter.",
    "Center the product with clear breathing room on all sides.",
  ].join(" "),
  electronics: [
    "Present the device as a clean, polished e-commerce product photograph.",
    "Preserve ports, buttons, screens (off or as shown), materials, and branding exactly. Do not invent ports or logos.",
    "Use a straight-on or slight three-quarter angle that shows the complete product.",
    "Center the product at about 55 to 70 percent of the frame height with breathing room on all sides.",
  ].join(" "),
  cosmetics: [
    "Present the bottle, jar, or compact as a clean, polished beauty-product catalog shot.",
    "Preserve bottle shape, cap, pump, label typography, and finish exactly. Do not rewrite label text.",
    "Stand the product upright and fully visible unless the reference clearly shows a different catalog pose.",
    "Center the product at about 55 to 70 percent of the frame height with breathing room on all sides.",
  ].join(" "),
  homeware: [
    "Present the homeware item as a clean, polished catalog product photograph.",
    "Preserve shape, material, texture, and any maker marks exactly.",
    "Show the complete object fully in frame with a natural stable resting pose.",
    "Center the product at about 55 to 70 percent of the frame height with breathing room on all sides.",
  ].join(" "),
  plants: [
    "Present the plant as a clean, polished product photograph of the sellable plant and its pot or planter if included.",
    "Preserve foliage, pot shape, color, and any labels exactly. Do not invent flowers or pot designs.",
    "Show the complete plant fully in frame, upright and centered.",
    "Leave clear breathing room above the foliage and beside the pot.",
  ].join(" "),
  accessories: [
    "Present the accessory as a clean, polished catalog product photograph.",
    "Preserve shape, materials, hardware, and branding exactly.",
    "Show the complete accessory fully in frame with a natural sellable arrangement.",
    "Center the product at about 55 to 70 percent of the frame height with breathing room on all sides.",
  ].join(" "),
  other: [
    "Present the product as a clean, polished professional e-commerce photograph.",
    "Show the complete product fully in frame at a natural sellable angle.",
    "Center the product at about 55 to 70 percent of the frame height with breathing room on all sides.",
  ].join(" "),
};

export function getPresentationInstructions(
  detection: FlatLayProductDetection,
): string {
  const hint = detection.recommendedPresentation.trim();
  const hintLine = hint
    ? `Follow this presentation hint when it does not conflict with product fidelity: ${hint}.`
    : "";

  if (detection.category === "clothing") {
    const subtype = detection.clothingSubtype ?? "other_clothing";
    return [getClothingPresentation(subtype), hintLine].filter(Boolean).join(" ");
  }

  return [PRESENTATION_BY_CATEGORY[detection.category], hintLine]
    .filter(Boolean)
    .join(" ");
}

export function buildStudioInstructions(
  backgroundPreset?: string | null,
): string {
  const preset = getStudioBackgroundPreset(
    backgroundPreset,
    DEFAULT_FLAT_LAY_BACKGROUND_PRESET,
  );
  const phrase = getStudioBackgroundPromptPhrase(preset);
  const marginLine =
    preset === "white"
      ? "Keep equal white margins on all four sides. The left and right margins must match each other, and the top and bottom margins must match each other."
      : "Keep equal margins on all four sides. The left and right margins must match each other, and the top and bottom margins must match each other.";

  return [
    "Generate a portrait image with a 4:5 aspect ratio (1024×1280).",
    marginLine,
    `Use a ${phrase} studio background, soft even lighting, and a subtle natural contact shadow under the product.`,
    "Remove the original background and any distracting objects. Do not add a person, mannequin, hanger, props, accessories, or any text, logo, or watermark that is not already on the product.",
    "The result must look like an authentic, polished, professionally photographed e-commerce product image.",
  ].join(" ");
}
