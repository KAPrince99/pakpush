"use client";

import { Button } from "@/components/ui/button";
import { BufferPendingSpinner } from "@/features/buffer/components/buffer-pending-spinner";
import { BUFFER_PUBLISH_UNKNOWN_MESSAGE } from "@/lib/buffer/publish-outcome";
import {
  bufferPublishAllFailedMessage,
  type BufferPublishResultChannel,
} from "@/lib/buffer/publish-result";

function channelResultText(
  channel: BufferPublishResultChannel,
  mode: "now" | "schedule",
) {
  if (channel.status === "succeeded") {
    return mode === "schedule"
      ? `${channel.label} scheduled successfully`
      : `${channel.label} posted successfully`;
  }

  if (channel.status === "unknown") {
    return `${channel.label}: ${BUFFER_PUBLISH_UNKNOWN_MESSAGE}`;
  }

  return `${channel.label} could not be posted`;
}

function SuccessMark({ delayMs }: { delayMs: number }) {
  return (
    <svg
      aria-hidden="true"
      className="h-16 w-16 shrink-0 text-emerald-600"
      viewBox="0 0 64 64"
    >
      <circle
        className="buffer-connected-check-circle"
        style={{ animationDelay: `${delayMs}ms` }}
        cx="32"
        cy="32"
        r="26"
      />
      <path
        className="buffer-connected-check-mark"
        style={{ animationDelay: `${delayMs + 380}ms` }}
        d="M20 33.5 28.5 42 45 24"
      />
    </svg>
  );
}

function ErrorMark({ delayMs = 0 }: { delayMs?: number }) {
  return (
    <svg
      aria-hidden="true"
      className="h-16 w-16 shrink-0 text-red-600"
      viewBox="0 0 64 64"
    >
      <circle
        className="buffer-connected-check-circle"
        style={{ animationDelay: `${delayMs}ms` }}
        cx="32"
        cy="32"
        r="26"
      />
      <path
        className="buffer-error-mark"
        style={{ animationDelay: `${delayMs + 380}ms` }}
        d="M22 22 42 42"
      />
      <path
        className="buffer-error-mark"
        style={{ animationDelay: `${delayMs + 380}ms` }}
        d="M42 22 22 42"
      />
    </svg>
  );
}

export function BufferPublishMixedNotice({
  mode,
  channels,
  retryingChannelId,
  onRetry,
  onRetryAll,
  onClose,
}: {
  mode: "now" | "schedule";
  channels: readonly BufferPublishResultChannel[];
  retryingChannelId: string | null;
  onRetry: (channelId: string) => void;
  onRetryAll: () => void;
  onClose: () => void;
}) {
  const busy = retryingChannelId != null;
  const allFailed =
    channels.length > 0 &&
    channels.every(
      (channel) =>
        channel.status === "failed" || channel.status === "unknown",
    );

  if (allFailed) {
    const retrying = busy;

    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="buffer-publish-all-failed-title"
          className="buffer-connected-pop w-full max-w-sm rounded-2xl border border-border bg-background px-6 py-8 shadow-lg"
        >
          <div className="mx-auto w-fit">
            <ErrorMark />
          </div>
          <h2
            id="buffer-publish-all-failed-title"
            className="mt-4 text-center text-lg font-semibold"
          >
            {bufferPublishAllFailedMessage(mode)}
          </h2>
          <div className="mt-6 flex items-center justify-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={busy}
              aria-busy={retrying}
              className="gap-1.5 border-border bg-hover text-foreground hover:bg-hover"
              onClick={onRetryAll}
            >
              {retrying ? <BufferPendingSpinner /> : null}
              Retry
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              className="border-border bg-hover text-foreground hover:bg-hover"
              onClick={onClose}
            >
              Close
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Publish results"
        className="buffer-connected-pop w-full max-w-sm rounded-2xl border border-border bg-background px-6 py-8 shadow-lg"
      >
        <ul className="space-y-6">
          {channels.map((channel, index) => {
            const canRetry =
              channel.status === "failed" || channel.status === "unknown";
            const retrying = retryingChannelId === channel.channelId;
            const delayMs = index * 140;

            return (
              <li
                key={channel.channelId}
                className="flex items-center gap-3"
              >
                <p className="min-w-0 flex-1 text-lg font-semibold leading-snug">
                  {channelResultText(channel, mode)}
                </p>
                <div className="flex shrink-0 items-center gap-2">
                  {canRetry ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={busy}
                      aria-busy={retrying}
                      className="gap-1.5 border-border bg-hover text-foreground hover:bg-hover"
                      onClick={() => onRetry(channel.channelId)}
                    >
                      {retrying ? <BufferPendingSpinner /> : null}
                      Retry
                    </Button>
                  ) : null}
                  {channel.status === "succeeded" ? (
                    <SuccessMark delayMs={delayMs} />
                  ) : (
                    <ErrorMark delayMs={delayMs} />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-8 flex justify-center">
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            className="border-border bg-hover text-foreground hover:bg-hover"
            onClick={onClose}
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
