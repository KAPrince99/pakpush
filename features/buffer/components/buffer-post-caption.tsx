"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Music, Smile } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { BufferChannelAvatar } from "@/features/buffer/components/buffer-channel-avatar";
import { BufferEmojiPicker } from "@/features/buffer/components/buffer-emoji-picker";
import { BufferFieldError } from "@/features/buffer/components/buffer-field-error";
import { STUDIO_LOCKED_CONTROL_CLASS } from "@/features/studio-shell/constants";
import type { BufferChannelPostFormat } from "@/features/buffer/lib/buffer-channel-draft";
import { bufferServiceDisplayName } from "@/features/buffer/lib/buffer-channel-label";
import { BUFFER_CAPTION_MAX_LENGTH } from "@/lib/buffer/caption";
import { cn } from "@/lib/utils";

const FORMATS = [
  { id: "post", label: "Post" },
  { id: "story", label: "Story" },
] as const satisfies ReadonlyArray<{
  id: BufferChannelPostFormat;
  label: string;
}>;

/** Default emoji-mart footprint (theme defaults). */
const PICKER_WIDTH = 352;
const PICKER_HEIGHT = 435;
const PICKER_GAP = 8;

type PickerPosition = {
  top: number;
  left: number;
};

function isInstagramService(service: string) {
  return service.trim().toLowerCase() === "instagram";
}

export function BufferPostCaption({
  value,
  format = "post",
  disabled,
  edited,
  error,
  placeholder = "Write a caption…",
  channelLabel,
  channel,
  onChange,
  onFormatChange,
}: {
  value: string;
  format?: BufferChannelPostFormat;
  disabled: boolean;
  edited: boolean;
  error?: string;
  placeholder?: string;
  channelLabel?: string | null;
  channel?: {
    name: string;
    service: string;
    avatar?: string | null;
  } | null;
  onChange: (value: string) => void;
  onFormatChange?: (format: BufferChannelPostFormat) => void;
}) {
  const showChannelPlaceholder = Boolean(channelLabel) && value.length === 0;
  const platformLabel = channel
    ? bufferServiceDisplayName(channel.service)
    : null;
  const allowStory = Boolean(channel && isInstagramService(channel.service));
  const formatOptions = allowStory
    ? FORMATS
    : FORMATS.filter((option) => option.id === "post");
  const boxRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const emojiButtonRef = useRef<HTMLButtonElement>(null);
  const pickerWrapRef = useRef<HTMLDivElement>(null);
  const selectionRef = useRef({ start: value.length, end: value.length });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerPosition, setPickerPosition] = useState<PickerPosition | null>(
    null,
  );
  const [mounted, setMounted] = useState(false);
  const length = value.length;
  const overLimit = length > BUFFER_CAPTION_MAX_LENGTH;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (allowStory || format !== "story") {
      return;
    }

    onFormatChange?.("post");
  }, [allowStory, format, onFormatChange]);

  const rememberSelection = useCallback(() => {
    const field = textareaRef.current;
    if (!field) {
      return;
    }

    selectionRef.current = {
      start: field.selectionStart,
      end: field.selectionEnd,
    };
  }, []);

  const updatePickerPosition = useCallback(() => {
    const button = emojiButtonRef.current;
    if (!button) {
      return;
    }

    const buttonRect = button.getBoundingClientRect();
    // Default-size picker: to the right of the emoji icon, rising upward.
    let left = buttonRect.right + PICKER_GAP;
    if (left + PICKER_WIDTH > window.innerWidth - 8) {
      left = Math.max(8, buttonRect.left - PICKER_WIDTH - PICKER_GAP);
    }

    // Align picker bottom with the button so the panel sits beside/above it.
    let top = buttonRect.bottom - PICKER_HEIGHT;
    top = Math.min(top, window.innerHeight - PICKER_HEIGHT - 8);
    top = Math.max(8, top);

    setPickerPosition((current) => {
      if (current && current.top === top && current.left === left) {
        return current;
      }

      return { top, left };
    });
  }, []);

  const insertEmoji = useCallback(
    (emoji: string) => {
      if (disabled) {
        return;
      }

      const start = selectionRef.current.start;
      const end = selectionRef.current.end;
      const next = `${value.slice(0, start)}${emoji}${value.slice(end)}`;

      if (next.length > BUFFER_CAPTION_MAX_LENGTH) {
        return;
      }

      onChange(next);
      const cursor = start + emoji.length;
      selectionRef.current = { start: cursor, end: cursor };
      setPickerOpen(false);
      setPickerPosition(null);

      requestAnimationFrame(() => {
        const field = textareaRef.current;
        if (!field) {
          return;
        }

        field.focus();
        field.setSelectionRange(cursor, cursor);
      });
    },
    [disabled, onChange, value],
  );

  useLayoutEffect(() => {
    if (!pickerOpen) {
      return;
    }

    updatePickerPosition();

    function onResize() {
      updatePickerPosition();
    }

    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [pickerOpen, updatePickerPosition]);

  useEffect(() => {
    if (!pickerOpen) {
      return;
    }

    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node | null;
      if (!target) {
        return;
      }

      if (emojiButtonRef.current?.contains(target)) {
        return;
      }

      const path = event.composedPath();
      if (
        path.some(
          (node) =>
            node instanceof Node &&
            (pickerWrapRef.current?.contains(node) ||
              emojiButtonRef.current?.contains(node)),
        )
      ) {
        return;
      }

      setPickerOpen(false);
      setPickerPosition(null);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPickerOpen(false);
        setPickerPosition(null);
      }
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [pickerOpen]);

  return (
    <div id="buffer-post-editor-caption" className="space-y-1.5">
      <div
        ref={boxRef}
        className={cn(
          "relative rounded-none border border-border bg-background px-4 py-3 shadow-none transition-[border-color,box-shadow] duration-200",
          "hover:border-accent/45 hover:shadow-[0_0_0_2px_color-mix(in_srgb,var(--accent)_10%,transparent),0_0_16px_color-mix(in_srgb,var(--accent)_12%,transparent)]",
          "focus-within:border-accent/55 focus-within:shadow-[0_0_0_2px_color-mix(in_srgb,var(--accent)_12%,transparent),0_0_18px_color-mix(in_srgb,var(--accent)_14%,transparent)]",
          disabled && STUDIO_LOCKED_CONTROL_CLASS,
        )}
      >
        {channel && platformLabel ? (
          <div className="mb-3 flex items-center gap-3">
            <BufferChannelAvatar
              name={channel.name}
              service={channel.service}
              avatarUrl={channel.avatar}
              size="md"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {platformLabel}
              </p>
              <p className="truncate text-xs text-muted">{channel.name}</p>
            </div>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-4">
          <div
            className="flex flex-wrap items-center gap-4"
            role="group"
            aria-label="Post format"
          >
            {formatOptions.map((option) => {
              const selected = option.id === format;

              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={disabled}
                  aria-pressed={selected}
                  className={cn(
                    "inline-flex items-center gap-2 bg-transparent p-0 text-sm shadow-none",
                    selected ? "text-foreground" : "text-muted",
                    disabled && "cursor-not-allowed opacity-60",
                  )}
                  onClick={() => {
                    if (disabled) {
                      return;
                    }
                    onFormatChange?.(option.id);
                  }}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-3.5 shrink-0 items-center justify-center border",
                      selected
                        ? "border-accent bg-accent text-[0.55rem] leading-none text-white"
                        : "border-border",
                    )}
                  >
                    {selected ? "✓" : ""}
                  </span>
                  {option.label}
                </button>
              );
            })}
          </div>
          {edited ? (
            <span className="text-xs font-medium text-muted">Edited</span>
          ) : null}
        </div>
        <label htmlFor="buffer-caption" className="sr-only">
          Caption
        </label>
        <div className="relative mt-2">
          {showChannelPlaceholder ? (
            <p
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 px-0 py-2 text-sm leading-relaxed text-muted"
            >
              Write a caption for{" "}
              <span
                key={channelLabel}
                className="buffer-caption-channel-feed text-base font-semibold"
              >
                {channelLabel}
              </span>
              …
            </p>
          ) : null}
          <Textarea
            ref={textareaRef}
            id="buffer-caption"
            rows={4}
            maxLength={BUFFER_CAPTION_MAX_LENGTH}
            disabled={disabled}
            className={cn(
              "min-h-24 resize-none rounded-none border-0 bg-transparent px-0 py-2 text-sm leading-relaxed shadow-none outline-none ring-0 placeholder:text-muted",
              "focus:border-0 focus:shadow-none focus:ring-0",
              disabled && STUDIO_LOCKED_CONTROL_CLASS,
            )}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onSelect={rememberSelection}
            onKeyUp={rememberSelection}
            onClick={rememberSelection}
            placeholder={showChannelPlaceholder ? undefined : placeholder}
          />
        </div>
        <div className="mt-1 flex items-center justify-between gap-3">
          <div className="flex items-center gap-0.5">
            <button
              ref={emojiButtonRef}
              type="button"
              aria-label="Add emoji"
              aria-expanded={pickerOpen}
              disabled={disabled}
              title="Add emoji"
              className={cn(
                "inline-flex size-8 items-center justify-center text-muted hover:text-foreground disabled:opacity-50",
                pickerOpen && "text-foreground",
              )}
              onMouseDown={(event) => {
                event.preventDefault();
                rememberSelection();
              }}
              onClick={() => {
                if (disabled) {
                  return;
                }

                setPickerOpen((open) => {
                  if (open) {
                    setPickerPosition(null);
                    return false;
                  }

                  return true;
                });
              }}
            >
              <Smile className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Choose music"
              disabled
              title="Choose music is coming soon"
              className="inline-flex size-8 items-center justify-center text-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Music className="size-4" aria-hidden />
            </button>
          </div>
          <p
            className={cn(
              "shrink-0 text-xs tabular-nums",
              overLimit ? "text-red-600" : "text-muted",
            )}
          >
            {length} / {BUFFER_CAPTION_MAX_LENGTH}
          </p>
        </div>
      </div>
      {mounted && pickerOpen && pickerPosition
        ? createPortal(
            <div
              ref={pickerWrapRef}
              className="fixed z-[80]"
              style={{ top: pickerPosition.top, left: pickerPosition.left }}
            >
              <BufferEmojiPicker onSelect={insertEmoji} />
            </div>,
            document.body,
          )
        : null}
      <BufferFieldError message={error} />
    </div>
  );
}
