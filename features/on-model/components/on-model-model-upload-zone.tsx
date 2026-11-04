"use client";

import { StudioModelUploadZone } from "@/features/studio-shell/components/studio-model-upload-zone";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";

export function OnModelModelUploadZone() {
  const uploadedModel = useOnModelStore((state) => state.uploadedModel);
  const setUploadedModel = useOnModelStore((state) => state.setUploadedModel);

  return (
    <StudioModelUploadZone
      uploadedModel={uploadedModel}
      onUploaded={setUploadedModel}
    />
  );
}
