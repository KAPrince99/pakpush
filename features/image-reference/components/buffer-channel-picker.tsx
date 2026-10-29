"use client";

import { memo, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { BufferFieldError } from "@/features/image-reference/components/buffer-field-error";
import { bufferChannelLabel } from "@/features/image-reference/lib/buffer-channel-label";
import { cn } from "@/lib/utils";
import type { BufferChannel } from "@/schemas/buffer/buffer.schema";

export const BufferChannelPicker = memo(function BufferChannelPicker({
  channels,
  addedIds,
  selectedIds,
  pending,
  failed,
  disabled,
  error,
  onToggle,
  onAdd,
}: {
  channels: BufferChannel[];
  addedIds: string[];
  selectedIds: string[];
  pending: boolean;
  failed: boolean;
  disabled: boolean;
  error?: string;
  onToggle: (channelId: string) => void;
  onAdd: (channelId: string) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const addedChannels = useMemo(
    () => channels.filter((channel) => addedIds.includes(channel.id)),
    [addedIds, channels],
  );
  const availableChannels = useMemo(
    () => channels.filter((channel) => !addedIds.includes(channel.id)),
    [addedIds, channels],
  );

  return (
    <div className="space-y-2">
      <Label id="buffer-channels-label">Selected Channels</Label>
      {pending ? <p className="text-sm text-muted">Loading channels...</p> : null}
      {failed ? (
        <p className="text-sm text-red-600">Buffer channels could not be loaded.</p>
      ) : null}
      {!pending && !failed && channels.length === 0 ? (
        <p className="text-sm text-muted">Connect a social channel in Buffer first.</p>
      ) : null}
      {channels.length > 0 ? (
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-labelledby="buffer-channels-label"
        >
          {addedChannels.map((channel) => {
            const selected = selectedIds.includes(channel.id);
            const label = bufferChannelLabel(channel);

            return (
              <button
                key={channel.id}
                type="button"
                aria-pressed={selected}
                disabled={disabled}
                className={cn(
                  "inline-flex items-center gap-2 border px-3 py-1.5 text-sm hover:bg-hover",
                  selected ? "border-foreground bg-hover" : "border-border",
                )}
                onClick={() => onToggle(channel.id)}
              >
                <span
                  aria-hidden
                  className={cn(
                    "flex size-4 items-center justify-center border text-xs leading-none",
                    selected ? "border-foreground" : "border-border",
                  )}
                >
                  {selected ? "✓" : ""}
                </span>
                {label}
              </button>
            );
          })}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled || availableChannels.length === 0}
            aria-expanded={pickerOpen}
            onClick={() => setPickerOpen((open) => !open)}
          >
            + Add more channels
          </Button>
        </div>
      ) : null}
      {pickerOpen && availableChannels.length > 0 ? (
        <div className="flex flex-wrap gap-2" aria-label="Add a channel">
          {availableChannels.map((channel) => (
            <button
              key={channel.id}
              type="button"
              className="border border-border px-3 py-1.5 text-sm hover:bg-hover"
              onClick={() => {
                onAdd(channel.id);
                setPickerOpen(false);
              }}
            >
              {bufferChannelLabel(channel)}
            </button>
          ))}
        </div>
      ) : null}
      <BufferFieldError message={error} />
    </div>
  );
});
