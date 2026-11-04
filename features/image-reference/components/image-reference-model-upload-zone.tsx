"use client";

import { StudioModelUploadZone } from "@/features/studio-shell/components/studio-model-upload-zone";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";

export function ImageReferenceModelUploadZone() {
  const uploadedModel = useImageReferenceStore((state) => state.uploadedModel);
  const setUploadedModel = useImageReferenceStore(
    (state) => state.setUploadedModel,
  );

  return (
    <StudioModelUploadZone
      uploadedModel={uploadedModel}
      onUploaded={setUploadedModel}
    />
  );
}
