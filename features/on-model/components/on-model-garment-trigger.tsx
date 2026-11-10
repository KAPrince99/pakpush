"use client";

import { memo, useCallback, useRef } from "react";
import {
  ON_MODEL_BOTTOM_SAMPLE_PHOTOS,
  ON_MODEL_TOP_SAMPLE_PHOTOS,
} from "@/features/on-model/sample-photos";
import { openOnModelGarmentPicker } from "@/features/on-model/open-garment-picker";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import type { OnModelGarmentKind } from "@/features/on-model/types";
import { StudioGarmentTrigger } from "@/features/studio-shell/components/studio-garment-trigger";
import { StudioSamplePhotosSheet } from "@/features/studio-shell/components/studio-sample-photos-sheet";
import {
  loadSamplePhotoAsUpload,
  type StudioSamplePhoto,
} from "@/features/studio-shell/sample-photos";
import { parseStudioUpload } from "@/features/studio-shell/parse-upload";

export const OnModelGarmentTrigger = memo(function OnModelGarmentTrigger({
  kind,
  disabled = false,
}: {
  kind: OnModelGarmentKind;
  disabled?: boolean;
}) {
  const views = useOnModelStore((state) => state[kind]);
  const uploadSheetKind = useOnModelStore((state) => state.garmentUploadSheetKind);
  const setGarmentFront = useOnModelStore((state) => state.setGarmentFront);
  const closeGarmentUploadSheet = useOnModelStore(
    (state) => state.closeGarmentUploadSheet,
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const sheetOpen = uploadSheetKind === kind;
  const samples =
    kind === "top" ? ON_MODEL_TOP_SAMPLE_PHOTOS : ON_MODEL_BOTTOM_SAMPLE_PHOTOS;

  const applyFront = useCallback(
    (file: Parameters<typeof setGarmentFront>[1]) => {
      setGarmentFront(kind, file);
      closeGarmentUploadSheet();
    },
    [closeGarmentUploadSheet, kind, setGarmentFront],
  );

  const onPickSample = useCallback(
    async (sample: StudioSamplePhoto) => {
      const uploaded = await loadSamplePhotoAsUpload(sample);
      applyFront({
        ...uploaded,
        confirmed: true,
      });
    },
    [applyFront],
  );

  const onPickDevice = useCallback(() => {
    inputRef.current?.click();
  }, []);

  return (
    <>
      <StudioGarmentTrigger
        kind={kind}
        views={views}
        disabled={disabled}
        onOpen={() => openOnModelGarmentPicker(kind)}
      />
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/jfif,.jfif"
        className="hidden"
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) {
            return;
          }

          const parsed = parseStudioUpload(file);
          if (!parsed.ok) {
            return;
          }

          applyFront({
            ...parsed.value,
            confirmed: true,
          });
        }}
      />
      <StudioSamplePhotosSheet
        open={sheetOpen}
        samples={samples}
        disabled={disabled}
        remainingSlots={1}
        title=""
        description=""
        onClose={closeGarmentUploadSheet}
        onPickSample={onPickSample}
        onPickDevice={onPickDevice}
      />
    </>
  );
});
