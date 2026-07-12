/**
 * Builds the studio portrait prompt. Input image is the person's real photo;
 * output should match Pak Studios preset style (e.g. Diego / Amani).
 */
export function buildStudioPortraitPrompt(): string {
  return [
    "Transform this photo into a professional fashion studio model portrait.",
    "Keep the person's exact identity: face shape, skin tone, hair, age, and",
    "unique features must stay recognizable and unchanged.",
    "Restyle to match a brand model catalog headshot:",
    "front-facing, centered head-and-shoulders framing, looking at camera,",
    "neutral calm expression, even soft studio lighting, sharp focus.",
    "Plain seamless white or very light gray studio background.",
    "Dress them in a simple plain white crew-neck t-shirt.",
    "Clean, photorealistic campaign look — not an illustration, filter, or",
    "stylized avatar. No logos, no text, no accessories unless already part of",
    "their identity (e.g. natural hair).",
  ].join(" ");
}
