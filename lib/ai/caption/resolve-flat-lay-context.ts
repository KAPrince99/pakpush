import "server-only";

import { resolveCaptionContext } from "@/lib/ai/caption/resolve-caption-context";
import type { CaptionProductContext } from "@/lib/ai/caption/types";

/** @deprecated Prefer resolveCaptionContext — kept as a thin alias. */
export async function resolveFlatLayCaptionContext(input: {
  userId: string;
  imageUrls: readonly string[];
  platform?: string;
  instructions?: string;
  existingCaption?: string;
}): Promise<CaptionProductContext> {
  return resolveCaptionContext(input);
}
