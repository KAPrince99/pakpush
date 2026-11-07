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
  const parts = [
    `Transform the provided product image into a premium commercial product photograph of a ${detection.productType}.`,
    "Use the first image as the exact product reference. Preserve the exact product shown, including its original color, silhouette, proportions, materials, texture, stitching, hardware, closures, patterns, brand logos, labels, tags, printed or embroidered text, and all distinctive design details.",
    "Keep every logo, brand mark, label, and product text exactly as shown. Do not omit, blur, simplify, or rewrite them.",
    "If the reference includes a person, mannequin, hanger, props, packaging clutter, or a busy background, use only the product's appearance.",
    "Do not redesign, recolor, embellish, simplify, or invent details for the product.",
  ];

  // Shared soft-polish language hurts clothing (keeps drapey/puffy volume).
  // Clothing gets its own straightened presentation block instead.
  if (detection.category !== "clothing") {
    parts.push(buildSharedPolishInstructions());
  }

  return parts.join(" ");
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

/**
 * One clothing presentation for tops, jackets, dresses, bottoms, shorts, trousers.
 * Target: professionally reconstructed catalogue packshot (vertical, balanced, invisible mannequin).
 */
function buildClothingPresentationInstructions(
  subtype: FlatLayClothingSubtype,
): string {
  const shared = [
    "PRIMARY OBJECTIVE: Transform the uploaded clothing item into a professionally arranged, premium e-commerce catalogue product photograph. Reconstruct the garment into its ideal, clean presentation regardless of how crumpled, wrinkled, folded, compressed, distorted, or poorly arranged it appears in the original reference. Use the reference to preserve the garment's identity and design, not to copy its original arrangement.",

    "1) VERTICAL ALIGNMENT: The garment must be upright, centered, and vertically aligned. Keep the neckline, collar, waistband, center body, and hem naturally aligned along a straight vertical axis. Do not tilt, rotate, sway, or arrange the garment diagonally.",

    "2) CLEAN AND STRAIGHTENED PRESENTATION: Professionally arrange and straighten the garment as if it has been carefully prepared by a clothing photographer. Remove unwanted wrinkles, accidental creases, compression marks, bunching, messy folds, and distorted fabric caused by poor storage or photography. Restore the garment's intended silhouette. Do not reproduce the crumpled or disorganized arrangement of the reference.",

    "3) BALANCED SYMMETRY: Keep the garment visually balanced. Corresponding shoulders, sleeves, arm openings, legs, pockets, and hems should have consistent positioning, height, and alignment wherever the original design allows. Do not create uneven shoulders, randomly positioned sleeves, twisted sections, or unnecessarily asymmetrical arrangements. Preserve intentional asymmetrical garment designs.",

    "4) STRUCTURED NATURAL SHAPE: Give the garment a clean, defined, naturally three-dimensional silhouette. Restore the intended shape of shoulders, collars, sleeves, body panels, waistlines, and hems. Remove unwanted sagging, collapsed areas, and messy billowing. Retain realistic garment volume and natural structure. Do not flatten, deflate, or remove the intended volume of padded, quilted, oversized, thick, or structured clothing.",

    "5) FABRIC AND WRINKLE TREATMENT: Remove unwanted wrinkles and accidental creases, but preserve intentional garment construction and material characteristics. Retain designed pleats, gathers, ruching, quilting, ribbing, distressing, and natural fabric texture. Preserve realistic material properties such as leather grain, nylon sheen, satin reflections, wool texture, denim structure, and natural fabric draping. The result should look professionally prepared, not artificially smooth or plastic.",

    "6) EXACT GARMENT PRESERVATION: Preserve the exact identity, design, proportions, colors, patterns, prints, material, and construction of the original garment. Maintain all original seams, stitching, panels, buttons, zippers, pockets, straps, collars, cuffs, labels, logos, fasteners, and distinctive details. Do not add, remove, duplicate, simplify, redesign, or invent garment features. Do not change the original garment into a different style.",

    "7) INVISIBLE MANNEQUIN PRESENTATION: Present the garment as if it were naturally worn by an invisible mannequin. Create a clean, structured, hollow form with realistic three-dimensional shape and natural garment volume. The garment should appear properly shaped and supported without showing a person, mannequin, body, hanger, hands, or supporting equipment.",

    "8) PRODUCT COMPOSITION: Show the entire garment, centered and upright, with all its edges, sleeves, straps, legs, and hems fully visible. Use a balanced product scale with sufficient negative space around the garment. Keep clear separation from the image boundaries. Do not crop any part of the garment, let it touch the frame edges, or make it unnecessarily small.",

    "9) LIGHTING AND SCENE: Apply soft, even professional product photography lighting that clearly reveals the garment's original colors, material, texture, and construction. Use only subtle, realistic shadows. No props, decorations, additional objects, text, borders, or background patterns.",

    "FINAL RESULT: The output must look like a professionally prepared premium fashion e-commerce catalogue photograph. Prioritize accurate garment reconstruction, clean alignment, balanced positioning, natural structure, and preservation of the original garment over reproducing the original photograph's wrinkles, folds, or arrangement.",
  ];

  if (subtype === "bottoms") {
    return [
      ...shared,
      "BOTTOMS-SPECIFIC PRESENTATION:",
      "Position the waistband horizontally, naturally level, and clearly visible. Keep the garment upright with both legs extending downward.",
      "Arrange both legs straight, open, and visually balanced, with consistent positioning and natural spacing. Preserve the original leg width, cut, taper, silhouette, and length. Do not force identical shapes if the original garment has an intentional asymmetric design.",
      "Keep the crotch area naturally shaped and properly defined. Do not merge the legs, overlap them unnecessarily, or create unnatural gaps.",
      "Clearly preserve and display the waistband, belt loops, fly, buttons, zippers, pockets, seams, stitching, and other original construction details.",
      "Show the complete garment, including the waistband and both leg openings. Do not crop the hems, invent sleeves, or add an upper-body section.",
    ].join(" ");
  }

  return [
    ...shared,
    "TOPS, DRESSES AND OUTERWEAR-SPECIFIC PRESENTATION:",
    "Keep the main body panel centered, upright, and naturally straight. Position the neckline or collar level and restore the garment's original shoulder shape. Keep the hem naturally aligned without changing its original design or shape.",

    "SLEEVES AND ARMS: If the garment has sleeves or arms, arrange both sides in a balanced, naturally extended position. Keep corresponding sleeves at approximately the same height and angle, extending outward from the shoulders with a slight natural downward angle where appropriate. Straighten twisted, folded, tangled, or crumpled sleeves. Preserve their original length, width, cut, cuffs, and shape. Do not tuck sleeves into the body, fold them unnecessarily, curl them, or position one sleeve significantly higher than the other.",

    "SLEEVELESS GARMENTS: If the garment is sleeveless, keep both arm openings clean, naturally shaped, clearly visible, and balanced. Do not fill the openings with invented fabric or alter their original shape.",

    "DRESSES: Preserve the complete dress silhouette, including the neckline, straps, bodice, waistline, skirt, and hem. Arrange the skirt naturally and evenly, removing unwanted bunching and messy folds while preserving intentional pleats, gathers, and natural draping. Keep the full dress length visible.",

    "JACKETS AND OUTERWEAR: Restore the original shoulder structure, collar shape, lapels, sleeves, cuffs, front panels, and hem. Retain the natural volume of padded, insulated, oversized, or structured jackets. Keep collars and lapels properly arranged and preserve the original position of zippers, buttons, pockets, and closures.",

    "Show the complete garment with clear space above the neckline or collar, below the hem, and beside both outer edges. Do not crop sleeves, straps, or any other part of the garment.",
  ].join(" ");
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
    return [buildClothingPresentationInstructions(subtype), hintLine]
      .filter(Boolean)
      .join(" ");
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
