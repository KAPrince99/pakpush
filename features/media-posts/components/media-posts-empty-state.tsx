"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { BufferActionButton } from "@/features/buffer/components/buffer-action-button";
import {
  BUFFER_CONNECT_ACTION,
  BUFFER_CONNECT_BODY,
  BUFFER_CONNECT_PATH,
  BUFFER_CONNECT_TITLE,
  BUFFER_NEW_TAB_NOTE,
  BUFFER_TAB_BLOCKED,
} from "@/features/buffer/constants";
import { APP_ROUTES } from "@/features/auth/constants";
import { BUFFER_CHANNELS_URL } from "@/lib/buffer/channels";

export function MediaPostsEmptyState({
  kind,
  onRefresh,
}: {
  kind: "not-connected" | "no-channels" | "no-posts";
  onRefresh?: () => void;
}) {
  const watchingRef = useRef(false);
  const onRefreshRef = useRef(onRefresh);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    function onVisibility() {
      if (!watchingRef.current || document.visibilityState !== "visible") {
        return;
      }
      onRefreshRef.current?.();
    }

    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  function openTab(url: string) {
    const tab = window.open(url, "_blank");
    if (!tab) {
      setBlocked(true);
      return;
    }
    setBlocked(false);
    watchingRef.current = true;
  }

  if (kind === "not-connected") {
    return (
      <div className="flex flex-col items-center justify-center border border-dashed border-border bg-hover px-6 py-16 text-center">
        <h2 className="text-base font-semibold text-foreground">
          {BUFFER_CONNECT_TITLE}
        </h2>
        <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
          {BUFFER_CONNECT_BODY}
        </p>
        <p className="mt-2 text-xs text-muted">{BUFFER_NEW_TAB_NOTE}</p>
        <BufferActionButton
          className="mt-6"
          onClick={() => openTab(BUFFER_CONNECT_PATH)}
        >
          {BUFFER_CONNECT_ACTION}
        </BufferActionButton>
        {blocked ? (
          <p className="mt-3 text-sm text-red-600">{BUFFER_TAB_BLOCKED}</p>
        ) : null}
      </div>
    );
  }

  if (kind === "no-channels") {
    return (
      <div className="flex flex-col items-center justify-center border border-dashed border-border bg-hover px-6 py-16 text-center">
        <h2 className="text-base font-semibold text-foreground">
          Add a social account
        </h2>
        <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
          Your Buffer connection is ready. Connect Instagram, Facebook, or
          another channel in Buffer, then posts you send from Studio will show
          up here.
        </p>
        <p className="mt-2 text-xs text-muted">{BUFFER_NEW_TAB_NOTE}</p>
        <BufferActionButton
          className="mt-6"
          onClick={() => openTab(BUFFER_CHANNELS_URL)}
        >
          Add Social channels
        </BufferActionButton>
        {blocked ? (
          <p className="mt-3 text-sm text-red-600">{BUFFER_TAB_BLOCKED}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center border border-dashed border-border bg-hover px-6 py-16 text-center">
      <h2 className="text-base font-semibold text-foreground">No posts yet</h2>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
        Posts you send to this account with Post now or Schedule will show up
        here.
      </p>
      <Link href={APP_ROUTES.apps} className="mt-6">
        <Button>Create in Studio</Button>
      </Link>
    </div>
  );
}
