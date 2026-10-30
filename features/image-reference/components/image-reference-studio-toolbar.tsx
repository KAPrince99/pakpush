"use client";

import { memo } from "react";
import { ImageReferenceProjectHeading } from "@/features/image-reference/components/image-reference-project-heading";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { StudioToolbar } from "@/features/studio-shell/components/studio-toolbar";

const DOWNLOAD_FILENAME = "pakpush-image-reference-mock.jpeg";

export const ImageReferenceStudioToolbar = memo(
  function ImageReferenceStudioToolbar() {
    const view = useImageReferenceStore((state) => state.view);
    const setView = useImageReferenceStore((state) => state.setView);
    const resetSession = useImageReferenceStore((state) => state.resetSession);
    const isGenerating = useImageReferenceStore(
      (state) => state.mockGenerationStatus === "processing",
    );
    const outputUrl = useImageReferenceStore((state) => state.outputUrl);
    const status = useImageReferenceStore(
      (state) => state.mockGenerationStatus,
    );
    const hasResult = status === "completed" && Boolean(outputUrl);

    return (
      <StudioToolbar
        view={view}
        onViewChange={setView}
        isGenerating={isGenerating}
        onNewProject={resetSession}
        resultUrl={hasResult ? outputUrl : null}
        downloadFilename={DOWNLOAD_FILENAME}
        heading={<ImageReferenceProjectHeading />}
      />
    );
  },
);
