"use client";

import { memo } from "react";
import { FlatLayProjectHeading } from "@/features/flat-lay/components/flat-lay-project-heading";
import { FLAT_LAY_DOWNLOAD_FILENAME } from "@/features/flat-lay/constants";
import { useFlatLayStore } from "@/features/flat-lay/store/flat-lay-store";
import { StudioToolbar } from "@/features/studio-shell/components/studio-toolbar";
import { useFlatLayStudioGenerate } from "@/hooks/flat-lay-generations/use-flat-lay-studio-generate";

export const FlatLayStudioToolbar = memo(function FlatLayStudioToolbar() {
  const resetSession = useFlatLayStore((state) => state.resetSession);
  const { isGenerating, resultUrl, resultUrls } = useFlatLayStudioGenerate();

  return (
    <StudioToolbar
      showViewTabs={false}
      isGenerating={isGenerating}
      onNewProject={resetSession}
      resultUrl={resultUrl}
      postImageUrls={resultUrls.length > 1 ? resultUrls : undefined}
      downloadFilename={FLAT_LAY_DOWNLOAD_FILENAME}
      heading={<FlatLayProjectHeading />}
      tourStudioKey="flat_lay"
    />
  );
});
