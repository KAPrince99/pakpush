import { STUDIO_TOUR_FORCE_SHOW } from "@/features/studio-tour/constants";

type TourStorageOptions = {
  key: string;
  forceShow?: boolean;
};

export function createTourStorage({
  key,
  forceShow = STUDIO_TOUR_FORCE_SHOW,
}: TourStorageOptions) {
  function isCompleted() {
    if (forceShow) {
      return false;
    }

    if (typeof window === "undefined") {
      return true;
    }

    return window.localStorage.getItem(key) === "1";
  }

  function markCompleted() {
    if (forceShow || typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(key, "1");
  }

  return { isCompleted, markCompleted };
}
