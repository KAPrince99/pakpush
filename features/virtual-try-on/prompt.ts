import { buildTryOnPrompt } from "@/features/generations/prompt";
import type { Product } from "@/features/products/types";
import { formatStudioGenerationNote } from "@/features/studio-shell/generation-options";

/**
 * StudioShell Virtual Try-On.
 * Uses the legacy high-fidelity try-on prompt with exactly two inputs:
 * person photograph + front glasses packshot (no side/clothing/shape images).
 */
export function buildVirtualTryOnPrompt(
  product: Product,
  generationNote?: string | null,
): string {
  const prompt = buildTryOnPrompt(product, {
    hasSideAngle: false,
    hasClothing: false,
    hasShapeReference: false,
  });

  const note = formatStudioGenerationNote(generationNote);
  return note ? `${prompt} ${note}` : prompt;
}
