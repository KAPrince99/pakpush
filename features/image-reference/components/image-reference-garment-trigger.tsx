"use client";

import { memo, useCallback, useRef } from "react";
import { openImageReferenceGarmentPicker } from "@/features/image-reference/open-garment-picker";
import {
  IMAGE_REFERENCE_BOTTOM_SAMPLE_PHOTOS,
  IMAGE_REFERENCE_TOP_SAMPLE_PHOTOS,
} from "@/features/image-reference/sample-photos";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import type { GarmentKind } from "@/features/image-reference/types";
import { StudioGarmentTrigger } from "@/features/studio-shell/components/studio-garment-trigger";
import { StudioSamplePhotosSheet } from "@/features/studio-shell/components/studio-sample-photos-sheet";
import {
  loadSamplePhotoAsUpload,
  type StudioSamplePhoto,
} from "@/features/studio-shell/sample-photos";
import { parseStudioUpload } from "@/features/studio-shell/parse-upload";

export const ImageReferenceGarmentTrigger = memo(
  function ImageReferenceGarmentTrigger({
    kind,
    disabled = false,
  }: {
    kind: GarmentKind;
    disabled?: boolean;
  }) {
    const views = useImageReferenceStore((state) => state[kind]);
    const uploadSheetKind = useImageReferenceStore(
      (state) => state.garmentUploadSheetKind,
    );
    const setGarmentFront = useImageReferenceStore(
      (state) => state.setGarmentFront,
    );
    const closeGarmentUploadSheet = useImageReferenceStore(
      (state) => state.closeGarmentUploadSheet,
    );
    const inputRef = useRef<HTMLInputElement>(null);
    const sheetOpen = uploadSheetKind === kind;
    const samples =
      kind === "top"
        ? IMAGE_REFERENCE_TOP_SAMPLE_PHOTOS
        : IMAGE_REFERENCE_BOTTOM_SAMPLE_PHOTOS;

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
          onOpen={() => openImageReferenceGarmentPicker(kind)}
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
  },
);
