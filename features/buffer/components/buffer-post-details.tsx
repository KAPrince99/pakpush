"use client";

import { Button } from "@/components/ui/button";
import { BufferChannelPicker } from "@/features/buffer/components/buffer-channel-picker";
import { BufferFieldError } from "@/features/buffer/components/buffer-field-error";
import { BufferPendingSpinner } from "@/features/buffer/components/buffer-pending-spinner";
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
  const busy = isSubmitting || sheet.draftSaving || sheet.captionGenerating;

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
        disabled={busy}
        error={sheet.channelError ?? errors.channelId?.message}
        afterChannels={
          <BufferPostCustomiseChannels
            active={sheet.editSeparately}
            disabled={busy}
            onToggle={sheet.toggleEditSeparately}
          />
        }
        trailing={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={busy}
              className="rounded-none border-border bg-hover text-foreground hover:bg-hover"
              onClick={sheet.openDrafts}
            >
              Drafts
            </Button>
            <BufferPostClose onClose={onClose} />
          </div>
        }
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
        disabled={busy}
        edited={sheet.captionEdited}
        error={sheet.captionGenerateError ?? errors.caption?.message}
        placeholder={captionPlaceholder}
        channelLabel={
          captionChannelLabel === "this channel" ? null : captionChannelLabel
        }
        channel={activeChannel ?? null}
        generating={sheet.captionGenerating}
        canGenerate={sheet.canGenerateCaption}
        onGenerate={() => {
          void sheet.generateCaption();
        }}
        onChange={sheet.setCaption}
        onFormatChange={sheet.setFormat}
      />
      <BufferPostFirstComment
        value={sheet.firstComment}
        disabled={busy}
        onChange={sheet.setFirstComment}
      />
      <BufferPostCollaborators
        value={sheet.collaborators}
        disabled={busy}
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
          disabled={busy}
          mode={sheet.mode}
          scheduledAt={scheduledAt}
          modeField={form.register("mode")}
          onModeChange={sheet.setPostMode}
          onSchedule={sheet.openSchedule}
        />
        <div
          id="buffer-post-editor-actions"
          className="flex flex-wrap items-center justify-end gap-2"
        >
          <Button
            type="button"
            variant="secondary"
            disabled={busy || !sheet.canSaveDraft}
            aria-busy={sheet.draftSaving}
            className="rounded-none border-border bg-hover text-foreground hover:bg-hover"
            onClick={() => {
              void sheet.saveDraft();
            }}
          >
            <span className="inline-flex items-center gap-2" aria-live="polite">
              {sheet.draftSaving ? (
                <BufferPendingSpinner tone="onSurface" />
              ) : null}
              Save as draft
            </span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={busy || !sheet.canPreview}
            className="rounded-none border-transparent bg-[color-mix(in_srgb,var(--warning)_42%,var(--background))] text-foreground hover:bg-[color-mix(in_srgb,var(--warning)_55%,var(--background))] disabled:bg-hover"
            onClick={sheet.openPreview}
          >
            Preview
          </Button>
          <BufferPostSubmit
            disabled={sheet.submitDisabled || sheet.draftSaving}
            pending={isSubmitting}
            label={sheet.submitLabel}
          />
        </div>
      </div>
    </>
  );
}
