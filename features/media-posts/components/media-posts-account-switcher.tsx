"use client";

import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { BufferChannelAvatar } from "@/features/buffer/components/buffer-channel-avatar";
import {
  BUFFER_CONNECT_PATH,
  BUFFER_TAB_BLOCKED,
} from "@/features/buffer/constants";
import { bufferChannelLabel } from "@/features/buffer/lib/buffer-channel-label";
import { BUFFER_CHANNELS_URL } from "@/lib/buffer/channels";
import { cn } from "@/lib/utils";
import type { BufferChannel } from "@/schemas/buffer/buffer.schema";

export function MediaPostsAccountSwitcher({
  channels,
  activeChannelId,
  pending,
  failed,
  needsBufferConnect = false,
  onSelect,
  onRefresh,
}: {
  channels: BufferChannel[];
  activeChannelId: string | null;
  pending: boolean;
  failed: boolean;
  needsBufferConnect?: boolean;
  onSelect: (channelId: string) => void;
  onRefresh: () => void;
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
      onRefreshRef.current();
    }

    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  function openAddTab() {
    const url = needsBufferConnect ? BUFFER_CONNECT_PATH : BUFFER_CHANNELS_URL;
    const tab = window.open(url, "_blank");
    if (!tab) {
      setBlocked(true);
      return;
    }
    setBlocked(false);
    watchingRef.current = true;
  }

  if (pending) {
    return (
      <div
        className="flex flex-wrap items-center gap-3"
        aria-busy="true"
        aria-label="Loading accounts"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="size-14 shrink-0 animate-pulse rounded-full bg-hover"
            aria-hidden
          />
        ))}
      </div>
    );
  }

  if (failed) {
    return (
      <p className="text-sm text-red-600">
        Buffer accounts could not be loaded.{" "}
        <button
          type="button"
          className="underline underline-offset-2"
          onClick={onRefresh}
        >
          Retry
        </button>
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div
        className="flex flex-wrap items-center gap-3"
        role="tablist"
        aria-label="Connected accounts"
      >
        {channels.map((channel) => {
          const active = activeChannelId === channel.id;
          const label = bufferChannelLabel(channel);
          const title = `${label} · ${channel.name}`;

          return (
            <button
              key={channel.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={title}
              title={title}
              className={cn(
                "flex size-14 shrink-0 items-center justify-center rounded-full p-0.5 transition-colors",
                active
                  ? "bg-foreground/10 ring-2 ring-foreground ring-offset-2 ring-offset-background"
                  : "hover:bg-hover",
              )}
              onClick={() => onSelect(channel.id)}
            >
              <BufferChannelAvatar
                name={channel.name}
                service={channel.service}
                avatarUrl={channel.avatar}
                size="md"
              />
            </button>
          );
        })}
        <button
          type="button"
          aria-label={
            needsBufferConnect ? "Connect Buffer" : "Add more accounts"
          }
          title={needsBufferConnect ? "Connect Buffer" : "Add more accounts"}
          className="flex size-14 shrink-0 items-center justify-center rounded-full border border-dashed border-border text-muted hover:bg-hover hover:text-foreground"
          onClick={openAddTab}
        >
          <Plus className="size-5" aria-hidden />
        </button>
      </div>
      {blocked ? (
        <p className="text-sm text-red-600">{BUFFER_TAB_BLOCKED}</p>
      ) : null}
    </div>
  );
}
