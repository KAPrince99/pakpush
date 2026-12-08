import { isCustomProduct } from "@/features/products/catalog";
import type { Product } from "@/features/products/types";
import { formatStudioGenerationNote } from "@/features/studio-shell/generation-options";

/**
 * Short, visual-only product facts for catalog SKUs.
 * IMAGE 2 always wins if there is a conflict.
 */
function buildProductDetailSentence(product: Product): string {
  const attributes: string[] = [];

  if (product.frameShape) attributes.push(`${product.frameShape} frame shape`);
  if (product.frameMaterial) attributes.push(`${product.frameMaterial} frame`);
  if (product.lensDescription) attributes.push(product.lensDescription);
  if (product.details) attributes.push(product.details);

  if (attributes.length === 0) return "";

  return `Product facts (IMAGE 2 wins if different): ${attributes.join("; ")}.`;
}

const IMAGE_ROLES = [
  "Virtual try-on edit with exactly two input images.",
  "IMAGE 1 is the original photograph of the person. This is the image to edit and preserve.",
  "IMAGE 2 is the glasses product packshot. It is the authoritative source for the exact glasses design, geometry, materials, finish, lens color, tint, and optical properties.",
] as const;

const TASK = [
  "TASK: Put the exact glasses from IMAGE 2 on the person in IMAGE 1.",
  "If the person already wears glasses or sunglasses, remove them completely and replace them with the glasses from IMAGE 2.",
  "Only introduce the new eyewear and the natural visual effects caused by wearing it.",
] as const;

const PRODUCT_FIDELITY = [
  "EXACT PRODUCT FIDELITY: reproduce the glasses from IMAGE 2 with zero redesign. They must be the same product, not a similar pair.",
  "Match the frame silhouette, lens outline, proportions, corner angles, rim thickness, bridge, nose pads, temples, hinges, end pieces, material, surface finish, and color.",
  "HARD GEOMETRY LOCK: the glasses must behave as a rigid object. Do not warp, bend, kink, stretch, or otherwise deform the frame, bridge, lenses, or temples beyond what is shown in IMAGE 2 (no crooked / bent frames).",
  "Preserve distinctive product geometry. Keep angular, wraparound, shield, or sport shapes angular. Never make them rounder, softer, or more fashion-like.",
  "Match the lens color, tint intensity, gradient, transparency, mirror coating, and surface finish exactly.",
  "Use only the glasses from IMAGE 2. Do not carry over its white background, studio lighting, shadows, reflections, or photographic artifacts.",
  "Perspective may change how the glasses appear, but must never change the identity or design of the product.",
] as const;

const LENS_TRANSPARENCY = [
  "LENS OPTICS: preserve the exact optical appearance of the lenses in IMAGE 2. Judge see-through behavior from IMAGE 2 first.",
  "Clear lenses remain transparent, allowing the eyes to remain naturally visible.",
  "Lightly tinted lenses such as yellow retain their tint while allowing appropriate visibility of the eyes.",
  "Black, dark, gray, and opaque lenses are non-see-through. The lens area must fully occlude the eyes: do not render any iris, pupil, or whites of the eyes through the lenses.",
  "Orange mirrored and other mirrored/iridium lenses are non-see-through. The lens interior is opaque; eyes must be fully hidden behind the lenses (no iris/pupil visible). Retain the reflective coating.",
  "Do not lighten, clear, or make see-through any black, gray, dark, orange mirrored, or otherwise non-see-through product lenses, even to keep the eyes visible.",
  "Never arbitrarily change a lens from transparent to opaque or from mirrored/opaque to transparent.",
  "Do not exaggerate transparency beyond what the actual product shows. Catalog examples: clear and yellow may show eyes; black, gray, and orange must not.",
] as const;

const FIT_AND_PHYSICS = [
  "FIT AND PLACEMENT: fit the glasses to the person's real facial anatomy, head angle, and camera perspective at natural scale.",
  "The bridge must sit naturally on the nose, with realistic nose-pad contact, frame positioning, and temple direction toward the ears.",
  "Infer realistic three-dimensional placement from IMAGE 2 and the person's pose in IMAGE 1.",
  "In front-facing, three-quarter, and profile views, show only the parts of the same product that would naturally be visible from that camera angle.",
  "Respect the natural depth and overlap between the glasses, eyebrows, hair, nose, cheeks, and ears.",
  "Add subtle contact shadows around the nose bridge, nose pads, frame edges, and temple contact points.",
  "The glasses must look physically attached to the face, never floating, disconnected, distorted, or pasted on.",
  "Do not rotate lens halves independently. Keep the left/right lens geometry consistent with IMAGE 2 and the temples straight (no kinks).",
] as const;

const LIGHTING_AND_REFLECTIONS = [
  "LIGHTING: match the glasses to the photograph's existing light direction, color temperature, brightness, and contrast.",
  "Do not introduce new dramatic lighting, artificial glow, excessive highlights, or lighting that does not exist in the original scene.",
  "ENVIRONMENT-AWARE REFLECTIONS: examine the visible environment, the person's head orientation, camera position, and the direction each lens faces before generating reflections.",
  "Distinguish objects behind the person from objects plausibly in front of them. Do not automatically reflect background objects simply because they appear in the photograph.",
  "Consider plausible environmental reflection sources such as windows, glass buildings, nearby architecture, bright skies, artificial lights, and photographers positioned in front of the person.",
  "When supported by the scene, subtly reflect these environmental elements in the lenses. A visible building or window in front of the person may produce a recognizable but naturally subdued reflection.",
  "Reflections must follow each lens's orientation, curvature, angle, and surface properties. The two lenses may show different reflections because they face different directions.",
  "Reflections must have realistic scale, brightness, gradients, soft transitions, and optical distortion. They must look like light reflected from real surroundings, never like photographs or textures pasted onto the lenses.",
  "Respect the actual lens coating. Clear lenses have subtle surface reflections, tinted lenses retain their tint, and mirrored lenses can have stronger environmental reflections.",
  "Do not invent specific objects, people, buildings, trees, windows, or detailed scenery when the photograph does not provide enough evidence to support those reflections.",
  "If the environment or reflection direction is uncertain, prefer subtle, naturally distributed environmental highlights instead of fabricated detailed reflections.",
  "For black, gray, dark, or mirrored lenses, stronger reflections and full eye occlusion are correct. Do not keep the eyes visible through those lenses.",
] as const;

const PRESERVE_AND_OUTPUT = [
  "PRESERVATION IS CRITICAL: preserve the original photograph pixel-for-pixel wherever possible outside the glasses and their immediate optical interaction areas.",
  "Do not change the person's identity, face structure, facial proportions, eyebrows, nose, ears, facial hair, skin texture, complexion, or expression.",
  "Eyes must be fully occluded by non-see-through lenses. Never make black, gray, dark, or mirrored lenses transparent just to preserve eye visibility.",
  "Do not regenerate, beautify, retouch, or reconstruct the person's face.",
  "Do not change the person's pose, head position, body, hands, hair, clothing, shoes, jewelry, bags, or other accessories.",
  "Do not change the background, environment, location, objects, architecture, trees, sky, lighting, shadows, exposure, color grading, camera angle, crop, composition, framing, or depth of field.",
  "Only allow natural occlusion, contact shadows, and optical reflections caused by the newly added glasses.",
  "The eyewear frame must not look crooked, bent, warped, or misaligned. It must remain the exact rigid shape of IMAGE 2.",
  "Maintain the original photograph's resolution, sharpness, texture, grain, and photographic quality.",
  "The final result must look like the original photograph captured with the person naturally wearing the exact glasses from IMAGE 2.",
  "Photorealistic. No CGI appearance, illustration, artificial beauty filters, text, watermarks, logos, or extra objects.",
] as const;

/**
 * StudioShell Virtual Try-On.
 * Inputs: original person photograph + one glasses product packshot.
 */
export function buildVirtualTryOnPrompt(
  product: Product,
  generationNote?: string | null,
): string {
  const custom = isCustomProduct(product);
  const color = product.color.toLowerCase();

  const prompt = [
    ...IMAGE_ROLES,
    ...TASK,
    custom
      ? "IMAGE 2 is the sole reference for the glasses. Follow its design, lens color, and see-through behavior exactly. If IMAGE 2 lenses are black, dark, gray, mirrored, reflective, or otherwise non-see-through, keep them non-see-through and do not reveal the eyes."
      : `Product note: ${color} lenses. If this differs from IMAGE 2, follow IMAGE 2.${
          color === "orange" || color === "gray"
            ? " These lenses are non-see-through; eyes must not be visible through them."
            : ""
        }`,
    custom ? "" : buildProductDetailSentence(product),
    ...PRODUCT_FIDELITY,
    ...LENS_TRANSPARENCY,
    ...FIT_AND_PHYSICS,
    ...LIGHTING_AND_REFLECTIONS,
    ...PRESERVE_AND_OUTPUT,
  ]
    .filter(Boolean)
    .join(" ");

  const note = formatStudioGenerationNote(generationNote);
  return note ? `${prompt} ${note}` : prompt;
}
