"use client";

import { memo, useCallback } from "react";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { StudioUploadCanvas } from "@/features/studio-shell/components/studio-upload-canvas";

export const ImageReferencePhotoCanvas = memo(function ImageReferencePhotoCanvas() {
  const reference = useImageReferenceStore((state) => state.reference);
  const setReference = useImageReferenceStore((state) => state.setReference);
  const onFile = useCallback(
    (file: File) => {
      setReference({
        file,
        previewUrl: URL.createObjectURL(file),
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || "image/jpeg",
      });
    },
    [setReference],
  );

  return (
    <StudioUploadCanvas
      previewUrl={reference?.previewUrl ?? null}
      previewAlt={reference?.fileName ?? "Reference photo"}
      emptyTitle="Upload reference"
      emptyDescription="JPG, PNG, WebP, AVIF, or JFIF up to 10MB. Scene, lights, and style stay locked."
      onFile={onFile}
    />
  );
});
