"use client";

import { memo } from "react";
import { OnModelProjectHeading } from "@/features/on-model/components/on-model-project-heading";
import {
  ON_MODEL_BACK_DOWNLOAD_FILENAME,
  ON_MODEL_DOWNLOAD_FILENAME,
} from "@/features/on-model/constants";
import { useOnModelStore } from "@/features/on-model/store/on-model-store";
import { StudioToolbar } from "@/features/studio-shell/components/studio-toolbar";
import { useOnModelStudioGenerate } from "@/hooks/on-model-generations/use-on-model-studio-generate";

export const OnModelStudioToolbar = memo(function OnModelStudioToolbar() {
  const resetSession = useOnModelStore((state) => state.resetSession);
  const resultView = useOnModelStore((state) => state.resultView);
  const { isGenerating, resultUrl, outputBackUrl, postImageUrls } =
    useOnModelStudioGenerate();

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
      tourStudioKey="on_model"
    />
  );
});
