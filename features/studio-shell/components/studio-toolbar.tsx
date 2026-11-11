"use client";

import { useMemo, type ReactNode } from "react";
import { DownloadButton } from "@/components/download-button";
import { NewProjectButton } from "@/components/new-project-button";
import { PostToSocialsButton } from "@/components/post-to-socials-button";
import { BufferToolbarNotices } from "@/features/buffer/components/buffer-toolbar-notices";
import { StudioTourHelpButton } from "@/features/studio-shell/components/studio-tour-help-button";
import { StudioViewTabs } from "@/features/studio-shell/components/studio-view-tabs";
import {
  STUDIO_LOCKED_CONTROL_CLASS,
  type StudioView,
} from "@/features/studio-shell/constants";
import { useBufferHandoff } from "@/hooks/buffer/use-buffer-handoff";
import type { StudioOnboardingKey } from "@/types/studio-onboarding";

type StudioToolbarBaseProps = {
  isGenerating: boolean;
  onNewProject: () => void;
  resultUrl: string | null;
  postImageUrls?: string[];
  downloadFilename: string;
  heading: ReactNode;
  tourStudioKey?: StudioOnboardingKey;
};

type StudioToolbarProps =
  | (StudioToolbarBaseProps & {
      showViewTabs?: true;
      view: StudioView;
      onViewChange: (view: StudioView) => void;
    })
  | (StudioToolbarBaseProps & {
      showViewTabs: false;
    });

export function StudioToolbar(props: StudioToolbarProps) {
  const {
    isGenerating,
    onNewProject,
    resultUrl,
    postImageUrls,
    downloadFilename,
    heading,
    tourStudioKey,
  } = props;
  const showViewTabs = props.showViewTabs !== false;
  const hasResult = Boolean(resultUrl);
  const handoff = useBufferHandoff({ hasResult, resultUrl, isGenerating });
  const sheetImageUrls = useMemo(() => {
    if (!resultUrl) {
      return null;
    }

    return postImageUrls && postImageUrls.length > 0
      ? postImageUrls
      : [resultUrl];
  }, [postImageUrls, resultUrl]);

  const actions = (
    <div className="flex items-center justify-end gap-2">
      {tourStudioKey ? (
        <StudioTourHelpButton
          studioKey={tourStudioKey}
          disabled={isGenerating}
        />
      ) : null}
      <NewProjectButton
        disabled={isGenerating}
        className={isGenerating ? STUDIO_LOCKED_CONTROL_CLASS : undefined}
        onClick={onNewProject}
      />
      <PostToSocialsButton
        id="studio-toolbar-post-to-socials"
        status={handoff.status}
        checking={handoff.checking}
        hasResult={hasResult}
        disabled={isGenerating}
        className={isGenerating ? STUDIO_LOCKED_CONTROL_CLASS : undefined}
        onClick={handoff.onBufferClick}
      />
      <DownloadButton
        url={resultUrl}
        filename={downloadFilename}
        disabled={isGenerating}
        className={isGenerating ? STUDIO_LOCKED_CONTROL_CLASS : undefined}
      />
    </div>
  );

  return (
    <div className="shrink-0 border-b border-border bg-background/80 px-4 py-4 sm:px-6">
      {showViewTabs ? (
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
          {heading}
          <StudioViewTabs
            view={props.view}
            isGenerating={isGenerating}
            onViewChange={props.onViewChange}
          />
          {actions}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          {heading}
          {actions}
        </div>
      )}
      <BufferToolbarNotices handoff={handoff} postImageUrls={sheetImageUrls} />
    </div>
  );
}
