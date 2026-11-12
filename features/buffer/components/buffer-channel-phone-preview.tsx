"use client";

import { memo } from "react";
import { Button } from "@/components/ui/button";
import { ChannelServicePreview } from "@/features/buffer/components/previews/social-phone-previews";
import type { ChannelPhonePreviewModel } from "@/features/buffer/lib/buffer-channel-preview";

type BufferChannelPhonePreviewProps = {
  items: ChannelPhonePreviewModel[];
  onBack: () => void;
};

export const BufferChannelPhonePreview = memo(function BufferChannelPhonePreview({
  items,
  onBack,
}: BufferChannelPhonePreviewProps) {
  return (
    <div className="flex min-h-0 flex-col gap-4 sm:col-span-2">
      <div className="flex shrink-0 items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-foreground">Post preview</h3>
          <p className="text-sm text-muted">
            How this post looks on each selected channel
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="rounded-none border-border bg-hover text-foreground hover:bg-hover"
          onClick={onBack}
        >
          Back
        </Button>
      </div>
      {items.length === 0 ? (
        <div className="flex flex-1 items-center justify-center border border-border bg-surface p-6">
          <p className="text-sm text-muted">
            Choose at least one channel to preview.
          </p>
        </div>
      ) : (
        <ul
          className="grid min-h-0 flex-1 grid-cols-1 gap-6 overflow-y-auto pb-4 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-8"
          aria-label="Channel post previews"
        >
          {items.map((item) => (
            <li
              key={item.channelId}
              className="min-w-0 [contain-intrinsic-size:auto_36rem] [content-visibility:auto]"
            >
              <ChannelServicePreview model={item} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});
