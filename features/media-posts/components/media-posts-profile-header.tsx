"use client";

import { BufferChannelAvatar } from "@/features/buffer/components/buffer-channel-avatar";
import {
  bufferChannelLabel,
  bufferServiceDisplayName,
} from "@/features/buffer/lib/buffer-channel-label";
import type { BufferChannel } from "@/schemas/buffer/buffer.schema";

export function MediaPostsProfileHeader({
  channel,
  postsCount,
  postsPending,
}: {
  channel: BufferChannel | null;
  postsCount: number;
  postsPending: boolean;
}) {
  if (!channel) {
    return (
      <div className="flex items-center gap-6 sm:gap-10">
        <div
          className="size-20 shrink-0 animate-pulse rounded-full bg-hover sm:size-24"
          aria-hidden
        />
        <div className="min-w-0 space-y-3">
          <div className="h-6 w-40 animate-pulse rounded bg-hover" />
          <div className="h-4 w-24 animate-pulse rounded bg-hover" />
        </div>
      </div>
    );
  }

  const label = bufferChannelLabel(channel);
  const service = bufferServiceDisplayName(channel.service);

  return (
    <div className="flex items-center gap-6 sm:gap-10">
      <BufferChannelAvatar
        name={channel.name}
        service={channel.service}
        avatarUrl={channel.avatar}
        size="lg"
      />
      <div className="min-w-0 space-y-3">
        <div>
          <h1 className="truncate text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {channel.name}
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            {label === channel.name ? service : `${label} · ${service}`}
          </p>
        </div>
        <dl className="flex items-baseline gap-6">
          <div>
            <dt className="sr-only">Posts</dt>
            <dd className="text-sm text-foreground">
              {postsPending ? (
                <span className="inline-block h-4 w-16 animate-pulse rounded bg-hover align-middle" />
              ) : (
                <>
                  <span className="font-semibold tabular-nums">
                    {postsCount}
                  </span>{" "}
                  <span className="text-muted">
                    {postsCount === 1 ? "post" : "posts"}
                  </span>
                </>
              )}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
