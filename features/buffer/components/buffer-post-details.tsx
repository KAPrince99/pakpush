"use client";

import { BufferChannelPicker } from "@/features/buffer/components/buffer-channel-picker";
import { BufferFieldError } from "@/features/buffer/components/buffer-field-error";
import { BufferPostCaption } from "@/features/buffer/components/buffer-post-caption";
import { BufferPostClose } from "@/features/buffer/components/buffer-post-close";
import { BufferPostCollaborators } from "@/features/buffer/components/buffer-post-collaborators";
import { BufferPostCustomiseChannels } from "@/features/buffer/components/buffer-post-customise-channels";
import { BufferPostFirstComment } from "@/features/buffer/components/buffer-post-first-comment";
import { BufferPostLastPublish } from "@/features/buffer/components/buffer-post-last-publish";
import { BufferPostSubmit } from "@/features/buffer/components/buffer-post-submit";
import { BufferPostTiming } from "@/features/buffer/components/buffer-post-timing";
import {
  bufferCaptionPlaceholder,
  bufferServiceDisplayName,
} from "@/features/buffer/lib/buffer-channel-label";
import type { BufferPostSheetState } from "@/hooks/buffer/use-buffer-post-sheet";

type BufferPostDetailsProps = {
  sheet: BufferPostSheetState;
  onClose: () => void;
};

export function BufferPostDetails({ sheet, onClose }: BufferPostDetailsProps) {
  const { form, isSubmitting, scheduledAt } = sheet;
  const errors = form.formState.errors;
  const activeChannel = sheet.editSeparately
    ? sheet.channelOptions.find((channel) => channel.id === sheet.activeChannelId)
    : undefined;
  const captionPlaceholder = bufferCaptionPlaceholder(null);
  const captionChannelLabel = sheet.editSeparately
    ? bufferServiceDisplayName(activeChannel?.service ?? "")
    : null;

  return (
    <>
      <BufferChannelPicker
        channels={sheet.channelOptions}
        addedIds={sheet.addedIds}
        selectedIds={sheet.selectedIds}
        activeChannelId={sheet.activeChannelId}
        editSeparately={sheet.editSeparately}
        pending={sheet.channelsPending}
        failed={sheet.channelsFailed}
        disabled={isSubmitting}
        error={sheet.channelError ?? errors.channelId?.message}
        afterChannels={
          <BufferPostCustomiseChannels
            active={sheet.editSeparately}
            disabled={isSubmitting}
            onToggle={sheet.toggleEditSeparately}
          />
        }
        trailing={<BufferPostClose onClose={onClose} />}
        onToggle={sheet.toggleChannel}
        onRefresh={sheet.refreshChannels}
      />
      <input type="hidden" {...form.register("channelId")} />
      <input
        type="hidden"
        defaultValue={scheduledAt}
        {...form.register("scheduledAt")}
      />
      <BufferPostCaption
        value={sheet.caption}
        format={sheet.format}
        disabled={isSubmitting}
        edited={sheet.captionEdited}
        error={errors.caption?.message}
        placeholder={captionPlaceholder}
        channelLabel={
          captionChannelLabel === "this channel" ? null : captionChannelLabel
        }
        channel={activeChannel ?? null}
        onChange={sheet.setCaption}
        onFormatChange={sheet.setFormat}
      />
      <BufferPostFirstComment
        value={sheet.firstComment}
        disabled={isSubmitting}
        onChange={sheet.setFirstComment}
      />
      <BufferPostCollaborators
        value={sheet.collaborators}
        disabled={isSubmitting}
        onChange={sheet.setCollaborators}
      />
      <BufferPostLastPublish
        pending={sheet.latestPending}
        failed={sheet.latestFailed}
        lines={sheet.savedChannelLines}
      />
      <BufferFieldError
        message={sheet.scheduleIsPast ? undefined : errors.scheduledAt?.message}
      />
      <BufferFieldError message={errors.root?.message} />
      <div className="mt-auto flex flex-wrap items-end justify-between gap-3">
        <BufferPostTiming
          disabled={isSubmitting}
          mode={sheet.mode}
          scheduledAt={scheduledAt}
          modeField={form.register("mode")}
          onModeChange={sheet.setPostMode}
          onSchedule={sheet.openSchedule}
        />
        <BufferPostSubmit
          disabled={sheet.submitDisabled}
          pending={isSubmitting}
          label={sheet.submitLabel}
        />
      </div>
    </>
  );
}
