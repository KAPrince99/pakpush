"use client";

import { memo, useCallback } from "react";
import { useVirtualTryOnStore } from "@/features/virtual-try-on/store/virtual-try-on-store";
import { StudioUploadTrigger } from "@/features/studio-shell/components/studio-upload-trigger";
import type { UploadedModel } from "@/features/models/types";
import { useVirtualTryOnStudioGenerate } from "@/hooks/virtual-try-on-generations/use-virtual-try-on-studio-generate";

export const VirtualTryOnPhotoUploader = memo(
  function VirtualTryOnPhotoUploader() {
    const personPhoto = useVirtualTryOnStore((state) => state.personPhoto);
    const setPersonPhoto = useVirtualTryOnStore(
      (state) => state.setPersonPhoto,
    );
    const { isGenerating } = useVirtualTryOnStudioGenerate();

    const onFiles = useCallback(
      (files: UploadedModel[]) => {
        const next = files[0];
        if (!next) {
          return;
        }
        setPersonPhoto(next);
      },
      [setPersonPhoto],
    );

    return (
      <StudioUploadTrigger
        label="Upload photo"
        ready={Boolean(personPhoto)}
        disabled={isGenerating}
        onFiles={onFiles}
      />
    );
  },
);
