"use client";

import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { BufferFieldError } from "@/features/buffer/components/buffer-field-error";
import { BufferChannelAvatar } from "@/features/buffer/components/buffer-channel-avatar";
import { BUFFER_TAB_BLOCKED } from "@/features/buffer/constants";
import { bufferChannelLabel } from "@/features/buffer/lib/buffer-channel-label";
import { BUFFER_CHANNELS_URL } from "@/lib/buffer/channels";
import { cn } from "@/lib/utils";
import type { BufferChannel } from "@/schemas/buffer/buffer.schema";

export const BufferChannelPicker = memo(function BufferChannelPicker({
  channels,
  addedIds,
  selectedIds,
  activeChannelId,
  editSeparately,
  pending,
  failed,
  disabled,
  error,
  trailing,
  afterChannels,
  onToggle,
  onRefresh,
}: {
  channels: BufferChannel[];
  addedIds: string[];
  selectedIds: string[];
  activeChannelId?: string | null;
  editSeparately?: boolean;
  pending: boolean;
  failed: boolean;
  disabled: boolean;
  error?: string;
  trailing?: ReactNode;
  afterChannels?: ReactNode;
  onToggle: (channelId: string) => void;
  onRefresh: () => void;
}) {
  const watchingRef = useRef(false);
  const [blocked, setBlocked] = useState(false);
  const addedChannels = useMemo(
    () => channels.filter((channel) => addedIds.includes(channel.id)),
    [addedIds, channels],
  );

  useEffect(() => {
    function onVisibility() {
      if (!watchingRef.current || document.visibilityState !== "visible") {
        return;
      }

      onRefresh();
    }

    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [onRefresh]);

  function openChannelTab() {
    const tab = window.open(BUFFER_CHANNELS_URL, "_blank");

    if (!tab) {
      setBlocked(true);
      return;
    }

    setBlocked(false);
    watchingRef.current = true;
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p id="buffer-channels-label" className="sr-only">
            Selected channels
          </p>
          {pending ? (
            <div
              id="buffer-post-editor-channels"
              className="flex flex-wrap items-center gap-2"
              aria-busy="true"
              aria-label="Loading channels"
            >
              {Array.from({ length: 3 }, (_, index) => (
                <div
                  key={index}
                  className="size-10 shrink-0 animate-pulse border border-border bg-hover"
                  aria-hidden="true"
                />
              ))}
              <div
                className="size-10 shrink-0 animate-pulse border border-dashed border-border bg-hover"
                aria-hidden="true"
              />
            </div>
          ) : null}
          {failed ? (
            <p id="buffer-post-editor-channels" className="text-sm text-red-600">
              Buffer channels could not be loaded.
            </p>
          ) : null}
          {!pending && !failed && channels.length === 0 ? (
            <p id="buffer-post-editor-channels" className="text-sm text-muted">
              Connect a social channel in Buffer first.
            </p>
          ) : null}
          {!pending && channels.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <div
                id="buffer-post-editor-channels"
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-labelledby="buffer-channels-label"
              >
                {addedChannels.map((channel) => {
                  const selected = selectedIds.includes(channel.id);
                  const active =
                    editSeparately && activeChannelId === channel.id;
                  const label = bufferChannelLabel(channel);
                  const title = `${label} · ${channel.name}`;

                  return (
                    <button
                      key={channel.id}
                      type="button"
                      aria-pressed={selected}
                      aria-current={active ? "true" : undefined}
                      aria-label={title}
                      title={title}
                      disabled={disabled}
                      style={active ? { borderColor: "#f97316" } : undefined}
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center p-0.5 hover:bg-hover",
                        active
                          ? "border-2 border-orange-500 bg-hover text-foreground"
                          : editSeparately
                            ? selected
                              ? "border-0 bg-hover text-foreground"
                              : "border-0 text-muted opacity-70"
                            : selected
                              ? "border border-foreground bg-hover text-foreground"
                              : "border border-border text-muted",
                        disabled && "opacity-50",
                      )}
                      onClick={() => onToggle(channel.id)}
                    >
                      <BufferChannelAvatar
                        name={channel.name}
                        service={channel.service}
                        avatarUrl={channel.avatar}
                        size="sm"
                      />
                    </button>
                  );
                })}
                <button
                  type="button"
                  aria-label="Add more channels"
                  title="Add more channels"
                  disabled={disabled}
                  className="flex size-10 shrink-0 items-center justify-center border border-dashed border-border text-muted hover:bg-hover hover:text-foreground disabled:opacity-50"
                  onClick={openChannelTab}
                >
                  <Plus className="size-4" aria-hidden />
                </button>
              </div>
              {afterChannels}
            </div>
          ) : null}
        </div>
        {trailing}
      </div>
      {blocked ? (
        <p className="text-sm text-red-600">{BUFFER_TAB_BLOCKED}</p>
      ) : null}
      <BufferFieldError message={error} />
    </div>
  );
});
