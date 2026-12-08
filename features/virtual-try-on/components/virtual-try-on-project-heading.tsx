"use client";

import { memo } from "react";
import {
  VIRTUAL_TRY_ON_LAB_DESCRIPTION,
  VIRTUAL_TRY_ON_LAB_LABEL,
  VIRTUAL_TRY_ON_SESSION_TITLE,
} from "@/features/virtual-try-on/constants";
import { useVirtualTryOnStore } from "@/features/virtual-try-on/store/virtual-try-on-store";
import { StudioProjectHeading } from "@/features/studio-shell/components/studio-project-heading";
import { useVirtualTryOnStudioGenerate } from "@/hooks/virtual-try-on-generations/use-virtual-try-on-studio-generate";

export const VirtualTryOnProjectHeading = memo(
  function VirtualTryOnProjectHeading() {
    const projectName = useVirtualTryOnStore((state) => state.projectName);
    const projectId = useVirtualTryOnStore((state) => state.projectId);
    const setProjectName = useVirtualTryOnStore(
      (state) => state.setProjectName,
    );
    const { isGenerating } = useVirtualTryOnStudioGenerate();

    return (
      <StudioProjectHeading
        toolLabel={VIRTUAL_TRY_ON_LAB_LABEL}
        toolDescription={VIRTUAL_TRY_ON_LAB_DESCRIPTION}
        projectName={projectName}
        projectId={projectId}
        onProjectNameChange={setProjectName}
        isGenerating={isGenerating}
        fallbackName={VIRTUAL_TRY_ON_SESSION_TITLE}
      />
    );
  },
);
