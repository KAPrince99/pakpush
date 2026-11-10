import { BUFFER_POST_TOUR_STORAGE_KEY } from "@/features/studio-tour/buffer-post/constants";
import { createTourStorage } from "@/features/studio-tour/storage";

export const bufferPostTourStorage = createTourStorage({
  key: BUFFER_POST_TOUR_STORAGE_KEY,
});
