"use client";

import { memo } from "react";
import {
  IMAGE_REFERENCE_LAB_DESCRIPTION,
  IMAGE_REFERENCE_LAB_LABEL,
  IMAGE_REFERENCE_SESSION_TITLE,
} from "@/features/image-reference/constants";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { StudioProjectHeading } from "@/features/studio-shell/components/studio-project-heading";

export const ImageReferenceProjectHeading = memo(
  function ImageReferenceProjectHeading() {
    const projectName = useImageReferenceStore((state) => state.projectName);
    const projectId = useImageReferenceStore((state) => state.projectId);
    const setProjectName = useImageReferenceStore(
      (state) => state.setProjectName,
    );
    const isGenerating = useImageReferenceStore(
      (state) => state.mockGenerationStatus === "processing",
    );

    return (
      <StudioProjectHeading
        toolLabel={IMAGE_REFERENCE_LAB_LABEL}
        toolDescription={IMAGE_REFERENCE_LAB_DESCRIPTION}
        projectName={projectName}
        projectId={projectId}
        onProjectNameChange={setProjectName}
        isGenerating={isGenerating}
        fallbackName={IMAGE_REFERENCE_SESSION_TITLE}
      />
    );
  },
);
