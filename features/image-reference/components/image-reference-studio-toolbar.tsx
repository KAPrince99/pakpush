"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BufferConnectedNotice } from "@/features/image-reference/components/buffer-connected-notice";
import { BufferReturnNotice } from "@/features/image-reference/components/buffer-return-notice";
import { BufferGuide } from "@/features/image-reference/components/buffer-guide";
import { BufferHandoffNotice } from "@/features/image-reference/components/buffer-handoff-notice";
import { BufferPostSheet } from "@/features/image-reference/components/buffer-post-sheet";
import { BufferIcon } from "@/features/image-reference/components/buffer-icon";
import { ImageReferenceProjectHeading } from "@/features/image-reference/components/image-reference-project-heading";
import {
  IMAGE_REFERENCE_BUFFER_ACTION_LABEL,
  IMAGE_REFERENCE_BUFFER_CHANNELS_ACTION,
  IMAGE_REFERENCE_BUFFER_CHANNELS_BODY,
  IMAGE_REFERENCE_BUFFER_CHANNELS_TITLE,
  IMAGE_REFERENCE_BUFFER_CHECK_MESSAGE,
  IMAGE_REFERENCE_BUFFER_HANDOFF_POLL_MS,
  IMAGE_REFERENCE_BUFFER_CONNECT_ACTION,
  IMAGE_REFERENCE_BUFFER_CONNECT_BODY,
  IMAGE_REFERENCE_BUFFER_CONNECT_PATH,
  IMAGE_REFERENCE_BUFFER_CONNECT_TITLE,
  IMAGE_REFERENCE_BUFFER_HOVER_LABEL,
  IMAGE_REFERENCE_BUFFER_NEED_LOOK_MESSAGE,
  IMAGE_REFERENCE_BUFFER_NEW_TAB_NOTE,
  IMAGE_REFERENCE_BUFFER_STILL_CONNECTED_MESSAGE,
  IMAGE_REFERENCE_BUFFER_TAB_BLOCKED,
  IMAGE_REFERENCE_SESSION_NEW_LABEL,
  IMAGE_REFERENCE_VIEWS,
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
import { useImageReferenceMockGenerate } from "@/features/image-reference/hooks/use-image-reference-mock-generate";
import { useBufferChannels } from "@/hooks/buffer/use-buffer-channels";
import { useBufferConnection } from "@/hooks/buffer/use-buffer-connection";
import { useImageReferenceStore } from "@/features/image-reference/store/image-reference-store";
import { studioIcons } from "@/features/studio/components/studio-icons";
import { useDownloadImage } from "@/hooks/use-download-image";
import { cn } from "@/lib/utils";

export function ImageReferenceStudioToolbar() {
  const view = useImageReferenceStore((state) => state.view);
  const setView = useImageReferenceStore((state) => state.setView);
  const resetSession = useImageReferenceStore((state) => state.resetSession);
  const { isGenerating, outputUrl, status } = useImageReferenceMockGenerate();
  const bufferConnection = useBufferConnection();
  const { download, isDownloading } = useDownloadImage();
  const hasResult = status === "completed" && Boolean(outputUrl);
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
  const bufferLabel = IMAGE_REFERENCE_BUFFER_ACTION_LABEL;
  const bufferSpacer =
    bufferLabel.length >= IMAGE_REFERENCE_BUFFER_HOVER_LABEL.length
      ? bufferLabel
      : IMAGE_REFERENCE_BUFFER_HOVER_LABEL;
  const bufferChecking = bufferConnection.isPending;
  const showNeedLook =
    bufferStatus === "ready" && !hasResult && !isGenerating;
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
  const PlusIcon = studioIcons.plus;
  const handoffRunRef = useRef(0);
  const resolveRef = useRef<() => Promise<void>>(async () => {});
  const refetchConnection = bufferConnection.refetch;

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
        const channels = await bufferChannels.refetch();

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
        hasLook: hasResult && Boolean(outputUrl),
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

  function openBufferTab(url: string) {
    const tab = window.open(url, "_blank");

    if (!tab) {
      setTabBlocked(true);
      return;
    }

    setTabBlocked(false);
    setGuide(null);
    setHandoffPhase("idle");
    setWatching(true);
  }

  async function onBufferClick() {
    if (bufferChecking || bufferStatus === "checking" || isGenerating) {
      return;
    }

    if (bufferStatus === "connection_error") {
      try {
        const next = await bufferConnection.refetch();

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

        const channels = await bufferChannels.refetch();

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

      if (hasResult && outputUrl) {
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

    if (hasResult && outputUrl) {
      setPostOpen(true);
    }
  }

  return (
    <div className="shrink-0 border-b border-border bg-background/80 px-4 py-4 sm:px-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <ImageReferenceProjectHeading />
        <div
          role="tablist"
          aria-label="Image Reference views"
          className="flex items-center gap-3"
        >
          {IMAGE_REFERENCE_VIEWS.map((item, index) => {
            const isActive = view === item.id;

            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                disabled={isGenerating}
                onClick={() => setView(item.id)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                  isActive
                    ? "border-accent bg-surface shadow-sm"
                    : "border-transparent bg-transparent hover:border-border hover:bg-surface",
                  isGenerating
                    ? "cursor-not-allowed opacity-50"
                    : "cursor-pointer",
                )}
              >
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-hover text-muted",
                  )}
                >
                  {index + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium">
                    {item.label}
                  </span>
                  <span className="hidden truncate text-xs text-muted xl:block">
                    {item.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="primary"
            className="gap-2"
            disabled={isGenerating}
            onClick={resetSession}
          >
            <PlusIcon />
            {IMAGE_REFERENCE_SESSION_NEW_LABEL}
          </Button>
          <Button
            type="button"
            disabled={isGenerating || bufferChecking}
            aria-label={bufferLabel}
            data-buffer-status={bufferStatus}
            className={
              bufferChecking
                ? "gap-2 bg-hover text-muted"
                : "group/share gap-2 bg-emerald-600 text-white hover:bg-emerald-700 hover:opacity-100"
            }
            onClick={onBufferClick}
          >
            <BufferIcon className="h-4 w-4 shrink-0" />
            <span className="relative inline-grid justify-items-start overflow-hidden">
              <span className="invisible col-start-1 row-start-1 whitespace-nowrap">
                {bufferSpacer}
              </span>
              <span className="col-start-1 row-start-1 whitespace-nowrap transition duration-300 ease-out group-hover/share:-translate-y-1.5 group-hover/share:opacity-0">
                {bufferLabel}
              </span>
              <span className="col-start-1 row-start-1 translate-y-1.5 whitespace-nowrap opacity-0 transition duration-300 ease-out group-hover/share:translate-y-0 group-hover/share:opacity-100">
                {IMAGE_REFERENCE_BUFFER_HOVER_LABEL}
              </span>
            </span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            aria-label="Download generated image"
            disabled={!hasResult || isDownloading}
            className={cn(
              "h-10 w-10 px-0",
              hasResult ? "text-foreground" : "text-muted",
            )}
            onClick={() => {
              if (!outputUrl) {
                return;
              }

              download(outputUrl, "pakstudios-image-reference-mock.jpeg");
            }}
          >
            <Download
              aria-hidden="true"
              className="h-5 w-5"
              strokeWidth={1.75}
            />
          </Button>
        </div>
      </div>
      {shownReturn === "denied" ||
      shownReturn === "error" ||
      shownReturn === "expired" ||
      shownReturn === "mismatch" ? (
        <BufferReturnNotice
          message={bufferReturnMessage(shownReturn)}
          onClose={() => setBufferReturn(null)}
        />
      ) : null}
      {shownReturn === "still" ? (
        <BufferReturnNotice
          message={IMAGE_REFERENCE_BUFFER_STILL_CONNECTED_MESSAGE}
          onClose={() => setBufferReturn(null)}
          error={false}
        />
      ) : null}
      {showCheckNotice ? (
        <BufferReturnNotice
          message={IMAGE_REFERENCE_BUFFER_CHECK_MESSAGE}
          onClose={() => setCheckDismissed(true)}
        />
      ) : null}
      {shownReturn === "connected" ? (
        <BufferConnectedNotice onDone={() => setBufferReturn(null)} />
      ) : null}
      {showNeedLook ? (
        <p className="mt-3 text-sm text-muted">
          {IMAGE_REFERENCE_BUFFER_NEED_LOOK_MESSAGE}
        </p>
      ) : null}
      {handoffPhase === "checking" || handoffPhase === "waiting" ? (
        <BufferHandoffNotice
          phase={handoffPhase}
          onCheck={() => {
            void resolveHandoff();
          }}
          onClose={() => setHandoffPhase("idle")}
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
          onClose={() => setGuide(null)}
          onAction={() => openBufferTab(IMAGE_REFERENCE_BUFFER_CONNECT_PATH)}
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
          onClose={() => setGuide(null)}
          onAction={() => openBufferTab(BUFFER_CHANNELS_URL)}
        />
      ) : null}
      {postOpen && outputUrl ? (
        <BufferPostSheet imageUrl={outputUrl} onClose={closePostSheet} />
      ) : null}
    </div>
  );
}
