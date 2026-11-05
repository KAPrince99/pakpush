"use client";

import { memo, useCallback } from "react";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import type { UploadedModel } from "@/features/models/types";
import { StudioGarmentSheet } from "@/features/studio-shell/components/studio-garment-sheet";

export const OnModelGarmentSheet = memo(function OnModelGarmentSheet() {
  const kind = useOnModelStore((state) => state.garmentSheetKind);
  const top = useOnModelStore((state) => state.top);
  const bottom = useOnModelStore((state) => state.bottom);
  const setGarmentFront = useOnModelStore((state) => state.setGarmentFront);
  const setGarmentBack = useOnModelStore((state) => state.setGarmentBack);
  const clearGarmentFront = useOnModelStore((state) => state.clearGarmentFront);
  const clearGarmentBack = useOnModelStore((state) => state.clearGarmentBack);
  const closeGarmentSheet = useOnModelStore((state) => state.closeGarmentSheet);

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
});
