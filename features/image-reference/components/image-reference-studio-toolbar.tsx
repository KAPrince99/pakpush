"use client";

import { memo } from "react";
import { ImageReferenceProjectHeading } from "@/features/image-reference/components/image-reference-project-heading";
import { IMAGE_REFERENCE_DOWNLOAD_FILENAME } from "@/features/image-reference/constants";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { StudioToolbar } from "@/features/studio-shell/components/studio-toolbar";
import { useImageReferenceStudioGenerate } from "@/hooks/image-reference-generations/use-image-reference-studio-generate";

export const ImageReferenceStudioToolbar = memo(
  function ImageReferenceStudioToolbar() {
    const view = useImageReferenceStore((state) => state.view);
    const setView = useImageReferenceStore((state) => state.setView);
    const resetSession = useImageReferenceStore((state) => state.resetSession);
    const { isGenerating, resultUrl } = useImageReferenceStudioGenerate();

    return (
      <StudioToolbar
        view={view}
        onViewChange={setView}
        isGenerating={isGenerating}
        onNewProject={resetSession}
        resultUrl={resultUrl}
        downloadFilename={IMAGE_REFERENCE_DOWNLOAD_FILENAME}
        heading={<ImageReferenceProjectHeading />}
      />
    );
  },
);
