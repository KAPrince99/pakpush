"use client";

import { memo } from "react";
import { VirtualTryOnProjectHeading } from "@/features/virtual-try-on/components/virtual-try-on-project-heading";
import { VIRTUAL_TRY_ON_DOWNLOAD_FILENAME } from "@/features/virtual-try-on/constants";
import { useVirtualTryOnStore } from "@/features/virtual-try-on/store/virtual-try-on-store";
import { StudioToolbar } from "@/features/studio-shell/components/studio-toolbar";
import { useVirtualTryOnStudioGenerate } from "@/hooks/virtual-try-on-generations/use-virtual-try-on-studio-generate";

export const VirtualTryOnStudioToolbar = memo(
  function VirtualTryOnStudioToolbar() {
    const resetSession = useVirtualTryOnStore((state) => state.resetSession);
    const { isGenerating, resultUrl } = useVirtualTryOnStudioGenerate();

    return (
      <StudioToolbar
        showViewTabs={false}
        isGenerating={isGenerating}
        onNewProject={resetSession}
        resultUrl={resultUrl}
        downloadFilename={VIRTUAL_TRY_ON_DOWNLOAD_FILENAME}
        heading={<VirtualTryOnProjectHeading />}
        tourStudioKey="virtual_try_on"
      />
    );
  },
);
