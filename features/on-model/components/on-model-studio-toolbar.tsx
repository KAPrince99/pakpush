"use client";

import { memo } from "react";
import { OnModelProjectHeading } from "@/features/on-model/components/on-model-project-heading";
import {
  ON_MODEL_BACK_DOWNLOAD_FILENAME,
  ON_MODEL_DOWNLOAD_FILENAME,
} from "@/features/on-model/constants";
import {
  selectResultUrl,
  useOnModelStore,
} from "@/features/on-model/store/on-model-store";
import { StudioToolbar } from "@/features/studio-shell/components/studio-toolbar";

export const OnModelStudioToolbar = memo(function OnModelStudioToolbar() {
  const resetSession = useOnModelStore((state) => state.resetSession);
  const isGenerating = useOnModelStore(
    (state) => state.generationStatus === "processing",
  );
  const resultUrl = useOnModelStore(selectResultUrl);
  const outputUrl = useOnModelStore((state) => state.outputUrl);
  const resultView = useOnModelStore((state) => state.resultView);
  const outputBackUrl = useOnModelStore((state) => state.outputBackUrl);
  const postImageUrls =
    outputUrl && outputBackUrl ? [outputUrl, outputBackUrl] : undefined;

  return (
    <StudioToolbar
      showViewTabs={false}
      isGenerating={isGenerating}
      onNewProject={resetSession}
      resultUrl={resultUrl}
      postImageUrls={postImageUrls}
      downloadFilename={
        resultView === "back" && outputBackUrl
          ? ON_MODEL_BACK_DOWNLOAD_FILENAME
          : ON_MODEL_DOWNLOAD_FILENAME
      }
      heading={<OnModelProjectHeading />}
    />
  );
});
