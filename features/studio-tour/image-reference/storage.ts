import { IMAGE_REFERENCE_TOUR_STORAGE_KEY } from "@/features/studio-tour/image-reference/constants";
import { createTourStorage } from "@/features/studio-tour/storage";

export const imageReferenceTourStorage = createTourStorage({
  key: IMAGE_REFERENCE_TOUR_STORAGE_KEY,
});
