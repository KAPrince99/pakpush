"use client";

import { memo, useCallback } from "react";
import { FLAT_LAY_MAX_PRODUCT_IMAGES } from "@/features/flat-lay/constants";
import {
  selectCanAddMorePhotos,
  useFlatLayStore,
} from "@/features/flat-lay/store/flat-lay-store";
import type { FlatLayProductPhoto } from "@/features/flat-lay/types";
import { FLAT_LAY_SAMPLE_PHOTOS } from "@/features/flat-lay/sample-photos";
import type { UploadedModel } from "@/features/models/types";
import { StudioUploadTrigger } from "@/features/studio-shell/components/studio-upload-trigger";

function createPhotoId() {
  return crypto.randomUUID();
}

export const FlatLayProductUploader = memo(function FlatLayProductUploader({
  disabled = false,
}: {
  disabled?: boolean;
}) {
  const productPhotos = useFlatLayStore((state) => state.productPhotos);
  const addProductPhotos = useFlatLayStore((state) => state.addProductPhotos);
  const canAddMore = useFlatLayStore(selectCanAddMorePhotos);

  const onFiles = useCallback(
    (files: UploadedModel[]) => {
      const remaining = FLAT_LAY_MAX_PRODUCT_IMAGES - productPhotos.length;
      if (remaining <= 0) {
        for (const file of files) {
          if (file.previewUrl.startsWith("blob:")) {
            URL.revokeObjectURL(file.previewUrl);
          }
        }
        return;
      }

      const toAdd: FlatLayProductPhoto[] = files
        .slice(0, remaining)
        .map((file) => ({
          ...file,
          id: createPhotoId(),
          confirmed: true,
        }));

      for (const file of files.slice(remaining)) {
        if (file.previewUrl.startsWith("blob:")) {
          URL.revokeObjectURL(file.previewUrl);
        }
      }

      addProductPhotos(toAdd);
    },
    [addProductPhotos, productPhotos.length],
  );

  return (
    <StudioUploadTrigger
      label="Upload Images"
      ready={productPhotos.length > 0}
      disabled={disabled || !canAddMore}
      multiple
      maxFiles={Math.max(
        FLAT_LAY_MAX_PRODUCT_IMAGES - productPhotos.length,
        0,
      )}
      samples={FLAT_LAY_SAMPLE_PHOTOS}
      onFiles={onFiles}
    />
  );
});
