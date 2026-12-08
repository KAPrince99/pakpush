import { BUFFER_POST_TOUR_STORAGE_KEY } from "@/features/studio-tour/buffer-post/constants";
import { FLAT_LAY_TOUR_STORAGE_KEY } from "@/features/studio-tour/flat-lay/constants";
import { IMAGE_REFERENCE_TOUR_STORAGE_KEY } from "@/features/studio-tour/image-reference/constants";
import { ON_MODEL_TOUR_STORAGE_KEY } from "@/features/studio-tour/on-model/constants";
import { VIRTUAL_TRY_ON_TOUR_STORAGE_KEY } from "@/features/studio-tour/virtual-try-on/constants";
import type { StudioOnboardingKey } from "@/types/studio-onboarding";

export const STUDIO_TOUR_LEGACY_STORAGE_KEYS: Record<
  StudioOnboardingKey,
  string
> = {
  flat_lay: FLAT_LAY_TOUR_STORAGE_KEY,
  on_model: ON_MODEL_TOUR_STORAGE_KEY,
  image_reference: IMAGE_REFERENCE_TOUR_STORAGE_KEY,
  virtual_try_on: VIRTUAL_TRY_ON_TOUR_STORAGE_KEY,
  buffer_post: BUFFER_POST_TOUR_STORAGE_KEY,
};
