"use client";

import { memo, useCallback } from "react";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import type { UploadedModel } from "@/features/models/types";
import { StudioGarmentSheet } from "@/features/studio-shell/components/studio-garment-sheet";

export const ImageReferenceGarmentSheet = memo(
  function ImageReferenceGarmentSheet() {
    const kind = useImageReferenceStore((state) => state.garmentSheetKind);
    const top = useImageReferenceStore((state) => state.top);
    const bottom = useImageReferenceStore((state) => state.bottom);
    const setGarmentFront = useImageReferenceStore(
      (state) => state.setGarmentFront,
    );
    const setGarmentBack = useImageReferenceStore(
      (state) => state.setGarmentBack,
    );
    const clearGarmentFront = useImageReferenceStore(
      (state) => state.clearGarmentFront,
    );
    const clearGarmentBack = useImageReferenceStore(
      (state) => state.clearGarmentBack,
    );
    const closeGarmentSheet = useImageReferenceStore(
      (state) => state.closeGarmentSheet,
    );

    const onFrontFile = useCallback(
      (file: UploadedModel) => {
        if (!kind) {
          return;
        }

        setGarmentFront(kind, {
          ...file,
          confirmed: true,
        });
      },
      [kind, setGarmentFront],
    );

    const onBackFile = useCallback(
      (file: UploadedModel) => {
        if (!kind) {
          return;
        }

        setGarmentBack(kind, file);
      },
      [kind, setGarmentBack],
    );

    const onFrontClear = useCallback(() => {
      if (!kind) {
        return;
      }

      clearGarmentFront(kind);
    }, [clearGarmentFront, kind]);

    const onBackClear = useCallback(() => {
      if (!kind) {
        return;
      }

      clearGarmentBack(kind);
    }, [clearGarmentBack, kind]);

    return (
      <StudioGarmentSheet
        kind={kind}
        views={kind === "top" ? top : kind === "bottom" ? bottom : null}
        onFrontFile={onFrontFile}
        onBackFile={onBackFile}
        onFrontClear={onFrontClear}
        onBackClear={onBackClear}
        onClose={closeGarmentSheet}
      />
    );
  },
);
