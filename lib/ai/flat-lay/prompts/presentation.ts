import type { FlatLayClothingSubtype } from "@/features/flat-lay/constants";
import type { FlatLayProductDetection } from "@/schemas/flat-lay/product-detection.schema";

export function buildProductFidelityInstructions(
  detection: FlatLayProductDetection,
): string {
  return [
    `Transform the provided product image into a premium commercial product photograph of a ${detection.productType}.`,
    "Use the first image as the exact product reference. Preserve the exact product shown, including its original color, silhouette, proportions, materials, texture, stitching, hardware, closures, patterns, brand logos, labels, tags, printed or embroidered text, and all distinctive design details.",
    "Keep every logo, brand mark, label, and product text exactly as shown. Do not omit, blur, simplify, or rewrite them.",
    "If the reference includes a person, mannequin, hanger, props, packaging clutter, or a busy background, use only the product's appearance.",
    "Do not redesign, recolor, embellish, simplify, or invent details for the product.",
  ].join(" ");
}

function clothingTopsPresentation(): string {
  return [
    "Do not copy a crooked, crumpled, or casually folded pose from the reference. Restyle the garment into a standard catalog flat-lay pose.",
    "Lay the front body panel flat, centered, and straight, with a straight horizontal hem and a neat collar.",
    "Extend both sleeves symmetrically out to the sides, angled slightly downward, with matching length and angle on left and right.",
    "Keep the sleeves straightened and open away from the torso. Do not tuck, fold, or curl the sleeves into the body.",
    "Smooth the front body panel over the inner sleeve edges so the sleeves emerge from under the front, like a classic e-commerce flat lay.",
    "Make the garment look well straightened and pressed, with clean edges and minimal casual wrinkles, while keeping realistic fabric texture.",
    "Place the complete garment clearly centered in the frame at a medium product scale, about 55 percent of the frame height.",
    "Do not make the garment fill the frame or touch the edges. Leave clear breathing room above the collar, below the hem, and beside both sleeve cuffs so the product feels centered, not oversized.",
  ].join(" ");
}

function clothingBottomsPresentation(): string {
  return [
    "Do not copy a crooked, crumpled, or casually folded pose from the reference. Restyle the bottoms into a standard catalog flat-lay pose.",
    "Lay the waistband square and level across the top. Keep both legs parallel, open, and evenly shaped with matching length and angle.",
    "Show the complete waistband, fly or fastening, pockets, and both leg openings. Do not invent sleeves or an upper-body panel.",
    "Make the garment look well straightened and pressed, with clean edges and minimal casual wrinkles, while keeping realistic fabric texture.",
    "Place the complete garment clearly centered in the frame at a medium product scale, about 55 percent of the frame height.",
    "Do not make the garment fill the frame or touch the edges. Leave clear breathing room above the waistband, below the hems, and beside both outer edges.",
  ].join(" ");
}

function clothingDressesPresentation(): string {
  return [
    "Do not copy a crooked, crumpled, or casually folded pose from the reference. Restyle the dress into a standard catalog flat-lay pose.",
    "Lay the dress front flat, centered, and straight, with a neat neckline and a clean hem.",
    "If sleeves are present, extend them symmetrically out to the sides, angled slightly downward, matching left and right. If sleeveless, keep the arm openings neat and empty.",
    "Make the garment look well straightened and pressed, with clean edges and minimal casual wrinkles, while keeping realistic fabric texture.",
    "Place the complete dress clearly centered in the frame at a medium product scale, about 55 percent of the frame height.",
    "Do not make the garment fill the frame or touch the edges. Leave clear breathing room above the neckline, below the hem, and on both sides.",
  ].join(" ");
}

function clothingOtherPresentation(): string {
  return [
    "Do not copy a crooked, crumpled, or casually folded pose from the reference. Restyle the garment into a clear catalog flat-lay pose.",
    "Lay the garment flat, centered, and fully visible with clean edges and realistic fabric texture.",
    "Place the complete garment clearly centered in the frame at a medium product scale, about 55 percent of the frame height.",
    "Do not make the garment fill the frame or touch the edges. Leave clear breathing room on all sides.",
  ].join(" ");
}

function getClothingPresentation(subtype: FlatLayClothingSubtype): string {
  switch (subtype) {
    case "tops":
      return clothingTopsPresentation();
    case "bottoms":
      return clothingBottomsPresentation();
    case "dresses":
      return clothingDressesPresentation();
    case "other_clothing":
      return clothingOtherPresentation();
  }
}

const PRESENTATION_BY_CATEGORY: Record<
  Exclude<FlatLayProductDetection["category"], "clothing">,
  string
> = {
  shoes: [
    "Present the footwear as a clean catalog product shot.",
    "Show the complete shoe or pair with sole, upper, laces or straps, and branding preserved.",
    "Use a natural sellable angle such as a slight three-quarter view unless the reference clearly shows a pair laid flat.",
    "Center the product at about 55 to 70 percent of the frame height with breathing room on all sides.",
  ].join(" "),
  bags: [
    "Present the bag upright at a suitable three-quarter catalog angle unless the reference is clearly a flat top-down view.",
    "Preserve handles, straps, stitching, hardware, zippers, and branding exactly.",
    "Show the complete bag, including straps, without cropping.",
    "Center the product at about 55 to 70 percent of the frame height with breathing room on all sides.",
  ].join(" "),
  jewelry: [
    "Present the jewelry as a clean macro-friendly catalog product shot on white.",
    "Preserve chain links, clasps, stones, metal finish, and tiny brand marks exactly.",
    "Keep the complete piece visible and neatly arranged without tangled clutter.",
    "Center the product with clear breathing room on all sides.",
  ].join(" "),
  electronics: [
    "Present the device as a clean e-commerce product photograph.",
    "Preserve ports, buttons, screens (off or as shown), materials, and branding exactly. Do not invent ports or logos.",
    "Use a straight-on or slight three-quarter angle that shows the complete product.",
    "Center the product at about 55 to 70 percent of the frame height with breathing room on all sides.",
  ].join(" "),
  cosmetics: [
    "Present the bottle, jar, or compact as a clean beauty-product catalog shot.",
    "Preserve bottle shape, cap, pump, label typography, and finish exactly. Do not rewrite label text.",
    "Stand the product upright and fully visible unless the reference clearly shows a different catalog pose.",
    "Center the product at about 55 to 70 percent of the frame height with breathing room on all sides.",
  ].join(" "),
  homeware: [
    "Present the homeware item as a clean catalog product photograph.",
    "Preserve shape, material, texture, and any maker marks exactly.",
    "Show the complete object fully in frame with a natural stable resting pose.",
    "Center the product at about 55 to 70 percent of the frame height with breathing room on all sides.",
  ].join(" "),
  plants: [
    "Present the plant as a clean product photograph of the sellable plant and its pot or planter if included.",
    "Preserve foliage, pot shape, color, and any labels exactly. Do not invent flowers or pot designs.",
    "Show the complete plant fully in frame, upright and centered.",
    "Leave clear breathing room above the foliage and beside the pot.",
  ].join(" "),
  accessories: [
    "Present the accessory as a clean catalog product photograph.",
    "Preserve shape, materials, hardware, and branding exactly.",
    "Show the complete accessory fully in frame with a natural sellable arrangement.",
    "Center the product at about 55 to 70 percent of the frame height with breathing room on all sides.",
  ].join(" "),
  other: [
    "Present the product as a clean professional e-commerce photograph.",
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

export function buildStudioInstructions(): string {
  return [
    "Generate a portrait image with a 4:5 aspect ratio (1024×1280).",
    "Keep equal white margins on all four sides. The left and right margins must match each other, and the top and bottom margins must match each other.",
    "Use a pure white studio background, soft even lighting, and a subtle natural contact shadow under the product.",
    "Remove the original background and any distracting objects. Do not add a person, mannequin, hanger, props, accessories, or any text, logo, or watermark that is not already on the product.",
    "The result must look like an authentic, professionally photographed e-commerce product image.",
  ].join(" ");
}
