"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BUFFER_CONNECT_PATH,
  BUFFER_HANDOFF_POLL_MS,
  type BufferReturn,
} from "@/features/buffer/constants";
import {
  bufferHandoffIsCurrent,
  bufferHandoffOutcome,
} from "@/features/buffer/lib/buffer-handoff";
import {
  forgetBufferReturn,
  readBufferReturn,
  resolveBufferReturn,
} from "@/features/buffer/lib/buffer-return";
import { bufferStudioStatus } from "@/features/buffer/lib/buffer-studio-status";
import { useBufferChannels } from "@/hooks/buffer/use-buffer-channels";
import { useBufferConnection } from "@/hooks/buffer/use-buffer-connection";
import { BUFFER_CHANNELS_URL } from "@/lib/buffer/channels";

export type BufferGuideKind = "connect" | "channels";

export type BufferHandoffPhase = "idle" | "checking" | "waiting";

export function useBufferHandoff({
  hasResult,
  resultUrl,
  isGenerating,
}: {
  hasResult: boolean;
  resultUrl: string | null;
  isGenerating: boolean;
}) {
  const bufferConnection = useBufferConnection();
  const connected = bufferConnection.data?.connected === true;
  const bufferChannels = useBufferChannels(connected);
  const status = bufferStudioStatus({
    connectionPending: bufferConnection.isPending,
    connectionFailed: bufferConnection.isError,
    connected,
    channelsPending: connected && bufferChannels.isPending,
    channelsFailed: connected && bufferChannels.isError,
    channelCount: bufferChannels.data?.length ?? 0,
  });
  const checking = bufferConnection.isPending;
  const [postOpen, setPostOpen] = useState(false);
  const [guide, setGuide] = useState<BufferGuideKind | null>(null);
  const [watching, setWatching] = useState(false);
  const [handoffPhase, setHandoffPhase] = useState<BufferHandoffPhase>("idle");
  const [tabBlocked, setTabBlocked] = useState(false);
  const [checkDismissed, setCheckDismissed] = useState(false);
  const [bufferReturn, setBufferReturn] = useState<BufferReturn | null>(null);
  const shownReturn = resolveBufferReturn(bufferReturn, {
    pending: bufferConnection.isPending,
    failed: bufferConnection.isError,
    connected,
  });
  const showCheckNotice =
    bufferConnection.isError && !checkDismissed && shownReturn === null;
  const handoffRunRef = useRef(0);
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

  const resolveHandoff = useCallback(async () => {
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
      const nextConnected = next.data?.connected === true;

      if (!next.isError && nextConnected) {
        const channels = await refetchChannels();

        if (!bufferHandoffIsCurrent(runId, handoffRunRef.current)) {
          return;
        }

        channelsFailed = channels.isError;
        channelCount = channels.data?.length ?? 0;
      }

      const outcome = bufferHandoffOutcome({
        connectionFailed: next.isError,
        connected: nextConnected,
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
  }, [hasResult, refetchChannels, refetchConnection]);

  const resolveRef = useRef(resolveHandoff);

  useEffect(() => {
    resolveRef.current = resolveHandoff;
  }, [resolveHandoff]);

  useEffect(() => {
    if (!watching) {
      return;
    }

    if (document.visibilityState === "hidden") {
      void refetchConnection();
    }

    const poll = window.setInterval(() => {
      void refetchConnection();
    }, BUFFER_HANDOFF_POLL_MS);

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
    if (checking || status === "checking" || isGenerating) {
      return;
    }

    if (status === "connection_error") {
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

    if (status === "not_connected") {
      setGuide("connect");
      setTabBlocked(false);
      return;
    }

    if (status === "connected_no_channels") {
      setGuide("channels");
      setTabBlocked(false);
      return;
    }

    if (resultUrl) {
      setPostOpen(true);
    }
  }, [checking, status, isGenerating, refetchChannels, refetchConnection, resultUrl]);

  const closePostSheet = useCallback(() => {
    setPostOpen(false);
  }, []);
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
    void resolveHandoff();
  }, [resolveHandoff]);
  const closeGuide = useCallback(() => {
    setGuide(null);
  }, []);
  const openConnectTab = useCallback(() => {
    openBufferTab(BUFFER_CONNECT_PATH);
  }, [openBufferTab]);
  const openChannelsTab = useCallback(() => {
    openBufferTab(BUFFER_CHANNELS_URL);
  }, [openBufferTab]);

  return {
    status,
    checking,
    shownReturn,
    showCheckNotice,
    handoffPhase,
    guide,
    tabBlocked,
    postOpen,
    onBufferClick,
    closePostSheet,
    dismissReturn,
    dismissCheck,
    closeHandoff,
    checkHandoff,
    closeGuide,
    openConnectTab,
    openChannelsTab,
  };
}

export type BufferHandoff = ReturnType<typeof useBufferHandoff>;
