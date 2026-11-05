import type { OnModelGarmentViews } from "@/features/on-model/types";
import { hasStudioGarmentPhoto } from "@/features/studio-shell/components/studio-garment-trigger";

export function hasOnModelGarmentPhoto(views: OnModelGarmentViews) {
  return hasStudioGarmentPhoto(views);
}

export function hasAnyOnModelGarment(
  top: OnModelGarmentViews,
  bottom: OnModelGarmentViews,
) {
  return hasOnModelGarmentPhoto(top) || hasOnModelGarmentPhoto(bottom);
}

export function hasOnModelGenerationGarmentUrls(generation: {
  top_front_url: string | null;
  top_back_url: string | null;
  bottom_front_url: string | null;
  bottom_back_url: string | null;
}) {
  return Boolean(
    generation.top_front_url ||
      generation.top_back_url ||
      generation.bottom_front_url ||
      generation.bottom_back_url,
  );
}
