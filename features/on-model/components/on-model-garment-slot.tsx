"use client";

import { memo, useCallback } from "react";
import { StudioGarmentSlot } from "@/features/studio-shell/components/studio-garment-slot";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import type { OnModelGarmentKind } from "@/features/on-model/types";
import type { UploadedModel } from "@/features/models/types";

export const OnModelGarmentSlot = memo(function OnModelGarmentSlot({
  kind,
}: {
  kind: OnModelGarmentKind;
}) {
  const views = useOnModelStore((state) => state[kind]);
  const setGarmentFront = useOnModelStore((state) => state.setGarmentFront);
  const setGarmentBack = useOnModelStore((state) => state.setGarmentBack);
  const clearGarmentFront = useOnModelStore((state) => state.clearGarmentFront);
  const clearGarmentBack = useOnModelStore((state) => state.clearGarmentBack);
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
