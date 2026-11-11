"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { BufferActionButton } from "@/features/buffer/components/buffer-action-button";
import {
  BUFFER_CHANNELS_ACTION,
  BUFFER_CHANNELS_INTRO,
  BUFFER_CHANNELS_STEPS,
  BUFFER_CHANNELS_TITLE,
  BUFFER_CONNECT_ACTION,
  BUFFER_CONNECT_INTRO,
  BUFFER_CONNECT_PATH,
  BUFFER_CONNECT_STEPS,
  BUFFER_CONNECT_TITLE,
  BUFFER_NEW_TAB_NOTE,
  BUFFER_TAB_BLOCKED,
} from "@/features/buffer/constants";
import { APP_ROUTES } from "@/features/auth/constants";
import { BUFFER_CHANNELS_URL } from "@/lib/buffer/channels";

function GuideSteps({
  steps,
}: {
  steps: readonly { title: string; detail: string }[];
}) {
  return (
    <ol className="mt-5 max-w-lg space-y-5 text-left">
      {steps.map((step, index) => (
        <li key={step.title} className="flex gap-4">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-sm font-semibold text-background">
            {index + 1}
          </span>
          <div className="min-w-0 pt-0.5">
            <p className="text-base font-semibold text-foreground sm:text-lg">
              {step.title}
            </p>
            <p className="mt-1 text-base leading-relaxed text-muted">
              {step.detail}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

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
        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          {BUFFER_CONNECT_TITLE}
        </h2>
        <p className="mt-3 max-w-lg text-base leading-relaxed text-muted">
          {BUFFER_CONNECT_INTRO}
        </p>
        <GuideSteps steps={BUFFER_CONNECT_STEPS} />
        <p className="mt-4 text-base text-muted">{BUFFER_NEW_TAB_NOTE}</p>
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
        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          {BUFFER_CHANNELS_TITLE}
        </h2>
        <p className="mt-3 max-w-lg text-base leading-relaxed text-muted">
          {BUFFER_CHANNELS_INTRO}
        </p>
        <GuideSteps steps={BUFFER_CHANNELS_STEPS} />
        <p className="mt-4 text-base text-muted">{BUFFER_NEW_TAB_NOTE}</p>
        <BufferActionButton
          className="mt-6"
          onClick={() => openTab(BUFFER_CHANNELS_URL)}
        >
          {BUFFER_CHANNELS_ACTION}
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
