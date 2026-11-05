"use client";

import { StudioModelUploadZone } from "@/features/studio-shell/components/studio-model-upload-zone";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import type { UploadedModel } from "@/features/models/types";

export function ImageReferenceModelUploadZone({
  onUploaded,
}: {
  onUploaded?: (file: UploadedModel) => void;
}) {
  const uploadedModel = useImageReferenceStore((state) => state.uploadedModel);
  const setUploadedModel = useImageReferenceStore(
    (state) => state.setUploadedModel,
  );

  return (
    <StudioModelUploadZone
      uploadedModel={uploadedModel}
      onUploaded={onUploaded ?? setUploadedModel}
    />
  );
}
