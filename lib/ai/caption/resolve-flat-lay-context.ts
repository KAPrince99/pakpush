import "server-only";

import type { CaptionProductContext } from "@/lib/ai/caption/types";
import { resolveCaptionContext } from "@/services/captions/resolve-caption-context";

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
