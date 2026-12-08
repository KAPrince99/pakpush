import { VIRTUAL_TRY_ON_TOUR_STORAGE_KEY } from "@/features/studio-tour/virtual-try-on/constants";
import { createTourStorage } from "@/features/studio-tour/storage";

export const virtualTryOnTourStorage = createTourStorage({
  key: VIRTUAL_TRY_ON_TOUR_STORAGE_KEY,
});
