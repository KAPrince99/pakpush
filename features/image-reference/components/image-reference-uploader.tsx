"use client";

import { memo, useCallback } from "react";
import { IMAGE_REFERENCE_SAMPLE_PHOTOS } from "@/features/image-reference/sample-photos";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { StudioUploadTrigger } from "@/features/studio-shell/components/studio-upload-trigger";
import type { UploadedModel } from "@/features/models/types";
import { useImageReferenceStudioGenerate } from "@/hooks/image-reference-generations/use-image-reference-studio-generate";

export const ImageReferenceUploader = memo(function ImageReferenceUploader() {
  const reference = useImageReferenceStore((state) => state.reference);
  const setReference = useImageReferenceStore((state) => state.setReference);
  const { isGenerating } = useImageReferenceStudioGenerate();

  const onFiles = useCallback(
    (files: UploadedModel[]) => {
      const next = files[0];
      if (!next) {
        return;
      }
      setReference(next);
    },
    [setReference],
  );

  return (
    <StudioUploadTrigger
      label="Upload Reference"
      ready={Boolean(reference)}
      disabled={isGenerating}
      samples={IMAGE_REFERENCE_SAMPLE_PHOTOS}
      onFiles={onFiles}
    />
  );
});
