/**
 * Builds the studio portrait prompt.
 *
 * Image order sent to the provider:
 * [0] style reference (catalog quality / pose / lighting only — not identity)
 * [1..] identity photos of the real person (one or more angles)
 */
export function buildStudioPortraitPrompt(
  identityPhotoCount: number,
  userPrompt?: string | null,
): string {
  const identityLine =
    identityPhotoCount <= 1
      ? "The remaining image is a photo of the real person who must appear in the output."
      : `The remaining ${identityPhotoCount} images are photos of the SAME real person from different angles or lighting. Use all of them together to lock their true identity.`;

  const trimmedUserPrompt = userPrompt?.trim();

  return [
    "Create a professional fashion studio model portrait for an eyewear brand catalog.",
    "IMAGE ROLES:",
    "The first image is a STYLE REFERENCE only. Match its production quality closely:",
    "skin realism and fine pores (not plastic or over-smoothed), even soft frontal studio lighting,",
    "subtle natural facial highlights, sharp focus across the face, centered frontal head-and-shoulders framing,",
    "square shoulders, direct eye contact, neutral calm expression, pure seamless white background,",
    "and a plain white crew-neck t-shirt.",
    "Do NOT copy the style-reference person's face, skin tone identity, hair, age, gender presentation,",
    "or likeness in any way. Steal the look of the photo, never the person.",
    identityLine,
    "IDENTITY RULES:",
    "Preserve the person's exact face shape, bone structure, skin tone, hairline, hairstyle, eye shape,",
    "nose, lips, age, and unique features. If multiple identity photos disagree slightly, prefer the clearest",
    "frontal view and stay faithful to the real person — do not invent a different face.",
    "OUTPUT:",
    "One photorealistic catalog headshot: front-facing, centered, looking at camera,",
    "neutral expression, even softbox-style lighting, deep focus, pure white seamless background,",
    "plain white crew-neck tee, clean commercial finish.",
    "No logos, text, jewelry, glasses, heavy makeup, filters, illustration, or stylized avatar look.",
    trimmedUserPrompt
      ? `User requested changes for this take (apply these while keeping identity and catalog studio style): ${trimmedUserPrompt}`
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}
