import {
  FLAT_LAY_MAX_PRODUCT_IMAGES,
  FLAT_LAY_MIN_PRODUCT_IMAGES,
} from "@/features/flat-lay/constants";
import type {
  FlatLayClientOutputMode,
  FlatLayProductPhoto,
} from "@/features/flat-lay/types";

type FlatLayGenerateState = {
  productPhotos: FlatLayProductPhoto[];
  outputMode: FlatLayClientOutputMode;
};

export const selectCanGenerate = (state: FlatLayGenerateState) => {
  const count = state.productPhotos.length;

  if (count < 1) {
    return false;
  }

  if (!state.productPhotos.every((photo) => photo.confirmed)) {
    return false;
  }

  if (count === 1) {
    return true;
  }

  return state.outputMode === "separate" || state.outputMode === "combined";
};

export const selectCanAddMorePhotos = (state: {
  productPhotos: FlatLayProductPhoto[];
}) => state.productPhotos.length < FLAT_LAY_MAX_PRODUCT_IMAGES;

export const selectNeedsOutputChoice = (state: {
  productPhotos: FlatLayProductPhoto[];
}) => state.productPhotos.length >= FLAT_LAY_MIN_PRODUCT_IMAGES;
