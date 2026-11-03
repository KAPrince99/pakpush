"use client";

import { memo } from "react";
import { FlatLayProjectHeading } from "@/features/flat-lay/components/flat-lay-project-heading";
import { FLAT_LAY_DOWNLOAD_FILENAME } from "@/features/flat-lay/constants";
import {
  selectResultUrl,
  useFlatLayStore,
} from "@/features/flat-lay/store/flat-lay-store";
import { StudioToolbar } from "@/features/studio-shell/components/studio-toolbar";

export const FlatLayStudioToolbar = memo(function FlatLayStudioToolbar() {
  const resetSession = useFlatLayStore((state) => state.resetSession);
  const isGenerating = useFlatLayStore(
    (state) => state.generationStatus === "processing",
  );
  const resultUrl = useFlatLayStore(selectResultUrl);

  return (
    <StudioToolbar
      showViewTabs={false}
      isGenerating={isGenerating}
      onNewProject={resetSession}
      resultUrl={resultUrl}
      downloadFilename={FLAT_LAY_DOWNLOAD_FILENAME}
      heading={<FlatLayProjectHeading />}
    />
  );
});
