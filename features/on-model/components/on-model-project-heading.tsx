"use client";

import { memo } from "react";
import {
  ON_MODEL_LAB_DESCRIPTION,
  ON_MODEL_LAB_LABEL,
  ON_MODEL_SESSION_TITLE,
} from "@/features/on-model/constants";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { StudioProjectHeading } from "@/features/studio-shell/components/studio-project-heading";
import { useOnModelStudioGenerate } from "@/hooks/on-model-generations/use-on-model-studio-generate";

export const OnModelProjectHeading = memo(function OnModelProjectHeading() {
  const projectName = useOnModelStore((state) => state.projectName);
  const projectId = useOnModelStore((state) => state.projectId);
  const setProjectName = useOnModelStore((state) => state.setProjectName);
  const { isGenerating } = useOnModelStudioGenerate();

  return (
    <StudioProjectHeading
      toolLabel={ON_MODEL_LAB_LABEL}
      toolDescription={ON_MODEL_LAB_DESCRIPTION}
      projectName={projectName}
      projectId={projectId}
      onProjectNameChange={setProjectName}
      isGenerating={isGenerating}
      fallbackName={ON_MODEL_SESSION_TITLE}
    />
  );
});
