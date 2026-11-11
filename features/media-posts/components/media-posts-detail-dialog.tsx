"use client";

import { useEffect } from "react";
import { Trash2, X } from "lucide-react";
import { AppImage } from "@/components/ui/app-image";
import { Button } from "@/components/ui/button";
import type { SucceededBufferPublish } from "@/types/buffer-publish-history";

function formatSentAt(
  iso: string,
  mode: "now" | "schedule",
  scheduledAt: string | null,
) {
  const date = new Date(mode === "schedule" && scheduledAt ? scheduledAt : iso);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function MediaPostsDetailDialog({
  post,
  channelName,
  onClose,
  onRequestDelete,
}: {
  post: SucceededBufferPublish;
  channelName?: string | null;
  onClose: () => void;
  onRequestDelete: () => void;
}) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const sentLabel = formatSentAt(post.createdAt, post.mode, post.scheduledAt);
  const timingLabel =
    post.mode === "schedule"
      ? sentLabel
        ? `Scheduled · ${sentLabel}`
        : "Scheduled"
      : sentLabel
        ? `Posted · ${sentLabel}`
        : "Posted";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Post details"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-elevated shadow-xl sm:flex-row"
      >
        <Button
          type="button"
          variant="secondary"
          aria-label="Close"
          className="absolute right-3 top-3 z-10 size-8 rounded-full p-0"
          onClick={onClose}
        >
          <X className="size-4" aria-hidden />
        </Button>
        <div className="relative aspect-square w-full shrink-0 bg-black sm:w-[55%]">
          <AppImage
            src={post.imageUrl}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 420px"
            className="object-contain"
            priority
          />
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto p-5 sm:p-6">
          {channelName ? (
            <p className="text-sm font-medium text-foreground">{channelName}</p>
          ) : null}
          <p className="whitespace-pre-wrap text-sm leading-6 text-foreground">
            {post.caption.trim() ? post.caption : "No caption"}
          </p>
          <div className="mt-auto space-y-3 border-t border-border pt-4">
            <div className="space-y-1 text-xs text-muted">
              <p>{timingLabel}</p>
              <p className="capitalize">
                {post.format === "story" ? "Story" : "Feed post"}
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              className="w-full justify-center gap-2"
              onClick={onRequestDelete}
            >
              <Trash2 className="size-4" aria-hidden />
              Delete
            </Button>
            <p className="text-xs leading-5 text-muted">
              Scheduled posts cancel on Buffer. Sent posts only leave Media
              Posts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
