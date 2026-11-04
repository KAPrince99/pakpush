"use client";

import { memo, useCallback } from "react";
import { StudioGarmentSlot } from "@/features/studio-shell/components/studio-garment-slot";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import type { GarmentKind } from "@/features/image-reference/types";
import type { UploadedModel } from "@/features/models/types";

export const ImageReferenceGarmentSlot = memo(function ImageReferenceGarmentSlot({
  kind,
}: {
  kind: GarmentKind;
}) {
  const views = useImageReferenceStore((state) => state[kind]);
  const setGarmentFront = useImageReferenceStore(
    (state) => state.setGarmentFront,
  );
  const setGarmentBack = useImageReferenceStore((state) => state.setGarmentBack);
  const clearGarmentFront = useImageReferenceStore(
    (state) => state.clearGarmentFront,
  );
  const clearGarmentBack = useImageReferenceStore(
    (state) => state.clearGarmentBack,
  );
  const onFrontFile = useCallback(
    (file: UploadedModel) => {
      setGarmentFront(kind, {
        ...file,
        confirmed: true,
      });
    },
    [kind, setGarmentFront],
  );
  const onBackFile = useCallback(
    (file: UploadedModel) => {
      setGarmentBack(kind, file);
    },
    [kind, setGarmentBack],
  );
  const onFrontClear = useCallback(() => {
    clearGarmentFront(kind);
  }, [clearGarmentFront, kind]);
  const onBackClear = useCallback(() => {
    clearGarmentBack(kind);
  }, [clearGarmentBack, kind]);

  return (
    <StudioGarmentSlot
      kind={kind}
      views={views}
      onFrontFile={onFrontFile}
      onBackFile={onBackFile}
      onFrontClear={onFrontClear}
      onBackClear={onBackClear}
    />
  );
});
