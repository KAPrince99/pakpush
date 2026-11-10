import { ON_MODEL_TOUR_STORAGE_KEY } from "@/features/studio-tour/on-model/constants";
import { createTourStorage } from "@/features/studio-tour/storage";

export const onModelTourStorage = createTourStorage({
  key: ON_MODEL_TOUR_STORAGE_KEY,
});
