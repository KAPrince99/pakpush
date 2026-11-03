"use client";

import { memo } from "react";
import {
  FLAT_LAY_LAB_DESCRIPTION,
  FLAT_LAY_LAB_LABEL,
  FLAT_LAY_SESSION_TITLE,
} from "@/features/flat-lay/constants";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import { StudioProjectHeading } from "@/features/studio-shell/components/studio-project-heading";

export const FlatLayProjectHeading = memo(function FlatLayProjectHeading() {
  const projectName = useFlatLayStore((state) => state.projectName);
  const projectId = useFlatLayStore((state) => state.projectId);
  const setProjectName = useFlatLayStore((state) => state.setProjectName);
  const isGenerating = useFlatLayStore(
    (state) => state.generationStatus === "processing",
  );

  return (
    <StudioProjectHeading
      toolLabel={FLAT_LAY_LAB_LABEL}
      toolDescription={FLAT_LAY_LAB_DESCRIPTION}
      projectName={projectName}
      projectId={projectId}
      onProjectNameChange={setProjectName}
      isGenerating={isGenerating}
      fallbackName={FLAT_LAY_SESSION_TITLE}
    />
  );
});
