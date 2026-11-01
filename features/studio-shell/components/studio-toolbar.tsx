"use client";

import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { DownloadButton } from "@/components/download-button";
import { NewProjectButton } from "@/components/new-project-button";
import { PostToSocialsButton } from "@/components/post-to-socials-button";
import { BufferConnectedNotice } from "@/features/image-reference/components/buffer-connected-notice";
import { BufferReturnNotice } from "@/features/image-reference/components/buffer-return-notice";
import { BufferGuide } from "@/features/image-reference/components/buffer-guide";
import { BufferHandoffNotice } from "@/features/image-reference/components/buffer-handoff-notice";
import { BufferPostSheet } from "@/features/image-reference/components/buffer-post-sheet";
import {
  IMAGE_REFERENCE_BUFFER_CHANNELS_ACTION,
  IMAGE_REFERENCE_BUFFER_CHANNELS_BODY,
  IMAGE_REFERENCE_BUFFER_CHANNELS_TITLE,
  IMAGE_REFERENCE_BUFFER_CHECK_MESSAGE,
  IMAGE_REFERENCE_BUFFER_HANDOFF_POLL_MS,
  IMAGE_REFERENCE_BUFFER_CONNECT_ACTION,
  IMAGE_REFERENCE_BUFFER_CONNECT_BODY,
  IMAGE_REFERENCE_BUFFER_CONNECT_PATH,
  IMAGE_REFERENCE_BUFFER_CONNECT_TITLE,
  IMAGE_REFERENCE_BUFFER_NEW_TAB_NOTE,
  IMAGE_REFERENCE_BUFFER_STILL_CONNECTED_MESSAGE,
  IMAGE_REFERENCE_BUFFER_TAB_BLOCKED,
  type ImageReferenceBufferReturn,
} from "@/features/image-reference/constants";
import {
  bufferReturnMessage,
  forgetBufferReturn,
  readBufferReturn,
  resolveBufferReturn,
} from "@/features/image-reference/lib/buffer-return";
import {
  bufferHandoffIsCurrent,
  bufferHandoffOutcome,
} from "@/features/image-reference/lib/buffer-handoff";
import { bufferStudioStatus } from "@/features/image-reference/lib/buffer-studio-status";
import { BUFFER_CHANNELS_URL } from "@/lib/buffer/channels";
import {
  STUDIO_LOCKED_CONTROL_CLASS,
  STUDIO_VIEWS,
  type StudioView,
} from "@/features/studio-shell/constants";
import { useBufferChannels } from "@/hooks/buffer/use-buffer-channels";
import { useBufferConnection } from "@/hooks/buffer/use-buffer-connection";
import { cn } from "@/lib/utils";

type StudioToolbarBaseProps = {
  isGenerating: boolean;
  onNewProject: () => void;
  resultUrl: string | null;
  postImageUrls?: string[];
  downloadFilename: string;
  heading: ReactNode;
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
  } = props;
  const showViewTabs = props.showViewTabs !== false;
  const bufferConnection = useBufferConnection();
  const hasResult = Boolean(resultUrl);
  const bufferConnected = bufferConnection.data?.connected === true;
  const bufferChannels = useBufferChannels(bufferConnected);
  const bufferStatus = bufferStudioStatus({
    connectionPending: bufferConnection.isPending,
    connectionFailed: bufferConnection.isError,
    connected: bufferConnected,
    channelsPending: bufferConnected && bufferChannels.isPending,
    channelsFailed: bufferConnected && bufferChannels.isError,
    channelCount: bufferChannels.data?.length ?? 0,
  });
  const bufferChecking = bufferConnection.isPending;
  const [postOpen, setPostOpen] = useState(false);
  const closePostSheet = useCallback(() => {
    setPostOpen(false);
  }, []);
  const [guide, setGuide] = useState<"connect" | "channels" | null>(null);
  const [watching, setWatching] = useState(false);
  const [handoffPhase, setHandoffPhase] = useState<"idle" | "checking" | "waiting">(
    "idle",
  );
  const [tabBlocked, setTabBlocked] = useState(false);
  const [checkDismissed, setCheckDismissed] = useState(false);
  const [bufferReturn, setBufferReturn] =
    useState<ImageReferenceBufferReturn | null>(null);
  const shownReturn = resolveBufferReturn(bufferReturn, {
    pending: bufferConnection.isPending,
    failed: bufferConnection.isError,
    connected: bufferConnected,
  });
  const showCheckNotice =
    bufferConnection.isError && !checkDismissed && shownReturn === null;
  const handoffRunRef = useRef(0);
  const resolveRef = useRef<() => Promise<void>>(async () => {});
  const refetchConnection = bufferConnection.refetch;
  const refetchChannels = bufferChannels.refetch;

  useEffect(() => {
    const result = readBufferReturn();

    if (!result) {
      return;
    }

    setBufferReturn(result);
    forgetBufferReturn();
  }, []);

  async function resolveHandoff() {
    const runId = handoffRunRef.current + 1;
    handoffRunRef.current = runId;
    setCheckDismissed(true);
    setHandoffPhase("checking");

    try {
      const next = await refetchConnection();

      if (!bufferHandoffIsCurrent(runId, handoffRunRef.current)) {
        return;
      }

      let channelsFailed = false;
      let channelCount = 0;
      const connected = next.data?.connected === true;

      if (!next.isError && connected) {
        const channels = await refetchChannels();

        if (!bufferHandoffIsCurrent(runId, handoffRunRef.current)) {
          return;
        }

        channelsFailed = channels.isError;
        channelCount = channels.data?.length ?? 0;
      }

      const outcome = bufferHandoffOutcome({
        connectionFailed: next.isError,
        connected,
        channelsFailed,
        channelCount,
        hasLook: hasResult,
      });

      if (!bufferHandoffIsCurrent(runId, handoffRunRef.current)) {
        return;
      }

      if (outcome === "failed") {
        setCheckDismissed(false);
        setHandoffPhase("idle");
        return;
      }

      if (outcome === "connect") {
        setWatching(false);
        setHandoffPhase("idle");
        setGuide("connect");
        setTabBlocked(false);
        return;
      }

      if (outcome === "waiting") {
        setHandoffPhase("waiting");
        return;
      }

      setWatching(false);
      setHandoffPhase("idle");

      if (outcome === "composer") {
        setPostOpen(true);
      }
    } catch {
      if (!bufferHandoffIsCurrent(runId, handoffRunRef.current)) {
        return;
      }

      setCheckDismissed(false);
      setHandoffPhase("idle");
    }
  }

  resolveRef.current = resolveHandoff;

  useEffect(() => {
    if (!watching) {
      return;
    }

    if (document.visibilityState === "hidden") {
      void refetchConnection();
    }

    const poll = window.setInterval(() => {
      void refetchConnection();
    }, IMAGE_REFERENCE_BUFFER_HANDOFF_POLL_MS);

    function onVisibility() {
      if (document.visibilityState === "hidden") {
        void refetchConnection();
        return;
      }

      void resolveRef.current();
    }

    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [watching, refetchConnection]);

  const openBufferTab = useCallback((url: string) => {
    const tab = window.open(url, "_blank");

    if (!tab) {
      setTabBlocked(true);
      return;
    }

    setTabBlocked(false);
    setGuide(null);
    setHandoffPhase("idle");
    setWatching(true);
  }, []);

  const onBufferClick = useCallback(async () => {
    if (bufferChecking || bufferStatus === "checking" || isGenerating) {
      return;
    }

    if (bufferStatus === "connection_error") {
      try {
        const next = await refetchConnection();

        if (next.isError) {
          setCheckDismissed(false);
          return;
        }

        setCheckDismissed(true);

        if (next.data?.connected !== true) {
          setGuide("connect");
          setTabBlocked(false);
          return;
        }

        const channels = await refetchChannels();

        if (channels.isError) {
          setCheckDismissed(false);
          return;
        }

        if ((channels.data?.length ?? 0) === 0) {
          setGuide("channels");
          setTabBlocked(false);
          return;
        }
      } catch {
        setCheckDismissed(false);
        return;
      }

      if (resultUrl) {
        setPostOpen(true);
      }
      return;
    }

    if (bufferStatus === "not_connected") {
      setGuide("connect");
      setTabBlocked(false);
      return;
    }

    if (bufferStatus === "connected_no_channels") {
      setGuide("channels");
      setTabBlocked(false);
      return;
    }

    if (resultUrl) {
      setPostOpen(true);
    }
  }, [
    bufferChecking,
    bufferStatus,
    isGenerating,
    refetchChannels,
    refetchConnection,
    resultUrl,
  ]);

  const dismissReturn = useCallback(() => {
    setBufferReturn(null);
  }, []);
  const dismissCheck = useCallback(() => {
    setCheckDismissed(true);
  }, []);
  const closeHandoff = useCallback(() => {
    setHandoffPhase("idle");
  }, []);
  const checkHandoff = useCallback(() => {
    void resolveRef.current();
  }, []);
  const closeGuide = useCallback(() => {
    setGuide(null);
  }, []);
  const openConnectTab = useCallback(() => {
    openBufferTab(IMAGE_REFERENCE_BUFFER_CONNECT_PATH);
  }, [openBufferTab]);
  const openChannelsTab = useCallback(() => {
    openBufferTab(BUFFER_CHANNELS_URL);
  }, [openBufferTab]);

  const actions = (
    <div className="flex items-center justify-end gap-2">
      <NewProjectButton
        disabled={isGenerating}
        className={isGenerating ? STUDIO_LOCKED_CONTROL_CLASS : undefined}
        onClick={onNewProject}
      />
      <PostToSocialsButton
        status={bufferStatus}
        checking={bufferChecking}
        hasResult={hasResult}
        disabled={isGenerating}
        className={isGenerating ? STUDIO_LOCKED_CONTROL_CLASS : undefined}
        onClick={onBufferClick}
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
      {shownReturn === "denied" ||
      shownReturn === "error" ||
      shownReturn === "expired" ||
      shownReturn === "mismatch" ? (
        <BufferReturnNotice
          message={bufferReturnMessage(shownReturn)}
          onClose={dismissReturn}
        />
      ) : null}
      {shownReturn === "still" ? (
        <BufferReturnNotice
          message={IMAGE_REFERENCE_BUFFER_STILL_CONNECTED_MESSAGE}
          onClose={dismissReturn}
          error={false}
        />
      ) : null}
      {showCheckNotice ? (
        <BufferReturnNotice
          message={IMAGE_REFERENCE_BUFFER_CHECK_MESSAGE}
          onClose={dismissCheck}
        />
      ) : null}
      {shownReturn === "connected" ? (
        <BufferConnectedNotice onDone={dismissReturn} />
      ) : null}
      {handoffPhase === "checking" || handoffPhase === "waiting" ? (
        <BufferHandoffNotice
          phase={handoffPhase}
          onCheck={checkHandoff}
          onClose={closeHandoff}
        />
      ) : null}
      {guide === "connect" ? (
        <BufferGuide
          title={IMAGE_REFERENCE_BUFFER_CONNECT_TITLE}
          body={IMAGE_REFERENCE_BUFFER_CONNECT_BODY}
          actionLabel={IMAGE_REFERENCE_BUFFER_CONNECT_ACTION}
          note={IMAGE_REFERENCE_BUFFER_NEW_TAB_NOTE}
          blocked={tabBlocked}
          blockedMessage={IMAGE_REFERENCE_BUFFER_TAB_BLOCKED}
          onClose={closeGuide}
          onAction={openConnectTab}
        />
      ) : null}
      {guide === "channels" ? (
        <BufferGuide
          title={IMAGE_REFERENCE_BUFFER_CHANNELS_TITLE}
          body={IMAGE_REFERENCE_BUFFER_CHANNELS_BODY}
          actionLabel={IMAGE_REFERENCE_BUFFER_CHANNELS_ACTION}
          note={IMAGE_REFERENCE_BUFFER_NEW_TAB_NOTE}
          blocked={tabBlocked}
          blockedMessage={IMAGE_REFERENCE_BUFFER_TAB_BLOCKED}
          onClose={closeGuide}
          onAction={openChannelsTab}
        />
      ) : null}
      {postOpen && resultUrl ? (
        <BufferPostSheet
          imageUrls={
            postImageUrls && postImageUrls.length > 0
              ? postImageUrls
              : [resultUrl]
          }
          onClose={closePostSheet}
        />
      ) : null}
    </div>
  );
}

const StudioViewTabs = memo(function StudioViewTabs({
  view,
  isGenerating,
  onViewChange,
}: {
  view: StudioView;
  isGenerating: boolean;
  onViewChange: (view: StudioView) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Studio views"
      className="flex items-center gap-3"
    >
      {STUDIO_VIEWS.map((item, index) => {
        const isActive = view === item.id;

        return (
          <div key={item.id} className="inline-grid">
            <NewProjectButton
              aria-hidden
              tabIndex={-1}
              className="pointer-events-none invisible col-start-1 row-start-1"
            />
            <button
              type="button"
              role="tab"
              aria-selected={isActive}
              disabled={isGenerating}
              onClick={() => onViewChange(item.id)}
              className={cn(
                "col-start-1 row-start-1 flex h-10 w-full min-w-0 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors",
                isActive
                  ? "border-accent bg-surface shadow-sm"
                  : "border-transparent bg-transparent hover:border-border hover:bg-surface",
                isGenerating ? "cursor-not-allowed" : "cursor-pointer",
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "bg-hover text-muted",
                )}
              >
                {index + 1}
              </span>
              <span>{item.label}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
});
