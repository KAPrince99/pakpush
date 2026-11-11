"use client";

import { PakpushSpinner } from "@/components/brand/pakpush-spinner";
import { Button } from "@/components/ui/button";
import { isCancellableScheduledPublish } from "@/lib/buffer/media-posts-delete";
import type { SucceededBufferPublish } from "@/types/buffer-publish-history";

export function MediaPostsDeleteConfirm({
  posts,
  error,
  busy,
  onCancel,
  onConfirm,
}: {
  posts: SucceededBufferPublish[];
  error?: string | null;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const count = posts.length;
  const allCancellable =
    count > 0 &&
    posts.every((post) =>
      isCancellableScheduledPublish({
        mode: post.mode,
        scheduledAt: post.scheduledAt,
        bufferPostId: post.bufferPostId,
      }),
    );
  const someCancellable = posts.some((post) =>
    isCancellableScheduledPublish({
      mode: post.mode,
      scheduledAt: post.scheduledAt,
      bufferPostId: post.bufferPostId,
    }),
  );

  const title =
    count === 1
      ? allCancellable
        ? "Cancel scheduled post?"
        : "Remove from Media Posts?"
      : allCancellable
        ? `Cancel ${count} scheduled posts?`
        : `Delete ${count} posts?`;

  const body =
    count === 1
      ? allCancellable
        ? "This removes it from Buffer so it will not publish, and clears it from Media Posts."
        : "This only clears it here. If it already went live, it stays on your social account."
      : allCancellable
        ? "These will be cancelled on Buffer and removed from Media Posts."
        : someCancellable
          ? "Scheduled ones cancel on Buffer. Already-sent ones only leave Media Posts — they stay on social accounts."
          : "This only clears them here. Live posts stay on your social accounts.";

  const confirmLabel =
    count === 1
      ? allCancellable
        ? "Cancel post"
        : "Remove"
      : allCancellable
        ? "Cancel posts"
        : "Delete";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onCancel}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-border bg-elevated p-6 shadow-xl"
      >
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
        {error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
        ) : null}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            Keep
          </Button>
          <Button
            disabled={busy}
            className="bg-red-600 text-white hover:bg-red-500 dark:bg-red-600 dark:text-white dark:hover:bg-red-500"
            onClick={onConfirm}
          >
            <span className="inline-flex items-center gap-2" aria-live="polite">
              {busy ? <PakpushSpinner /> : null}
              {confirmLabel}
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}
