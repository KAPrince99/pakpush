"use client";

import { BufferChannelPicker } from "@/features/buffer/components/buffer-channel-picker";
import { BufferFieldError } from "@/features/buffer/components/buffer-field-error";
import { BufferPostCaption } from "@/features/buffer/components/buffer-post-caption";
import { BufferPostClose } from "@/features/buffer/components/buffer-post-close";
import { BufferPostLastPublish } from "@/features/buffer/components/buffer-post-last-publish";
import { BufferPostSubmit } from "@/features/buffer/components/buffer-post-submit";
import { BufferPostTiming } from "@/features/buffer/components/buffer-post-timing";
import type { BufferPostSheetState } from "@/hooks/buffer/use-buffer-post-sheet";

type BufferPostDetailsProps = {
  sheet: BufferPostSheetState;
  onClose: () => void;
};

export function BufferPostDetails({ sheet, onClose }: BufferPostDetailsProps) {
  const { form, isSubmitting, scheduledAt } = sheet;
  const errors = form.formState.errors;

  return (
    <>
      <BufferPostClose onClose={onClose} />
      <BufferPostCaption
        disabled={isSubmitting}
        error={errors.caption?.message}
        field={form.register("caption")}
      />
      <input type="hidden" {...form.register("channelId")} />
      <input
        type="hidden"
        defaultValue={scheduledAt}
        {...form.register("scheduledAt")}
      />
      <BufferChannelPicker
        channels={sheet.channelOptions}
        addedIds={sheet.addedIds}
        selectedIds={sheet.selectedIds}
        pending={sheet.channelsPending}
        failed={sheet.channelsFailed}
        disabled={isSubmitting}
        error={errors.channelId?.message}
        onToggle={sheet.toggleChannel}
        onRefresh={sheet.refreshChannels}
      />
      <BufferPostLastPublish
        pending={sheet.latestPending}
        failed={sheet.latestFailed}
        lines={sheet.savedChannelLines}
      />
      <BufferPostTiming
        disabled={isSubmitting}
        mode={sheet.mode}
        scheduledAt={scheduledAt}
        modeField={form.register("mode")}
        onSchedule={sheet.openSchedule}
      />
      <BufferFieldError
        message={
          sheet.imageIsPublic
            ? undefined
            : "Buffer needs a public image link. This preview only lives on your computer."
        }
      />
      <BufferFieldError
        message={sheet.scheduleIsPast ? undefined : errors.scheduledAt?.message}
      />
      <BufferFieldError message={errors.root?.message} />
      <BufferPostSubmit
        disabled={sheet.submitDisabled}
        pending={isSubmitting}
        label={sheet.submitLabel}
      />
    </>
  );
}
