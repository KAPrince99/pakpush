"use client";

import { memo, useCallback, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { BufferConnectedNotice } from "@/features/buffer/components/buffer-connected-notice";
import { BufferDuplicateImageDialog } from "@/features/buffer/components/buffer-duplicate-image-dialog";
import { BufferFieldError } from "@/features/buffer/components/buffer-field-error";
import { BufferPostDetails } from "@/features/buffer/components/buffer-post-details";
import { BufferPostDirtyCloseDialog } from "@/features/buffer/components/buffer-post-dirty-close-dialog";
import { BufferPostDraftsList } from "@/features/buffer/components/buffer-post-drafts-list";
import { BufferPostFrame } from "@/features/buffer/components/buffer-post-frame";
import { BufferPostImagePicker } from "@/features/buffer/components/buffer-post-image-picker";
import { BufferChannelPhonePreview } from "@/features/buffer/components/buffer-channel-phone-preview";
import { BufferPostPreview } from "@/features/buffer/components/buffer-post-preview";
import { BufferPostSchedule } from "@/features/buffer/components/buffer-post-schedule";
import { BufferPublishMixedNotice } from "@/features/buffer/components/buffer-publish-mixed-notice";
import { BufferReturnNotice } from "@/features/buffer/components/buffer-return-notice";
import { BufferPostTour } from "@/features/studio-tour/buffer-post/buffer-post-tour";
import {
  useBufferPostSheet,
  type BufferPostCaptionSheetLink,
} from "@/hooks/buffer/use-buffer-post-sheet";
import { cn } from "@/lib/utils";
import type { PrepareContentDraft } from "@/schemas/buffer/prepare-content-draft.schema";

type BufferPostSheetProps = {
  imageUrls: string[];
  onClose: () => void;
  initialDraft?: PrepareContentDraft | null;
  initialCaption?: string;
  captionSheet?: BufferPostCaptionSheetLink | null;
};

export const BufferPostSheet = memo(function BufferPostSheet({
  imageUrls,
  onClose,
  initialDraft = null,
  initialCaption = "",
  captionSheet = null,
}: BufferPostSheetProps) {
  const sheet = useBufferPostSheet(
    imageUrls,
    initialDraft,
    initialCaption,
    captionSheet,
  );

  const handleClose = useCallback(() => {
    const result = sheet.requestClose();
    if (result === "close") {
      onClose();
    }
  }, [onClose, sheet]);

  const handleDiscardClose = useCallback(() => {
    sheet.cancelDirtyClose();
    onClose();
  }, [onClose, sheet]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const tourHidden =
    sheet.viewingDrafts ||
    sheet.viewingPreview ||
    sheet.pickingImage ||
    sheet.pickingTime ||
    Boolean(sheet.pendingImageUrls) ||
    sheet.confirmingClose ||
    Boolean(sheet.addedMessage) ||
    Boolean(sheet.draftSavedMessage);

  let content: ReactNode = null;

  if (sheet.postedMessage) {
    content = (
      <BufferConnectedNotice message={sheet.postedMessage} onDone={onClose} />
    );
  } else if (sheet.publishOutcomes && sheet.publishOutcomes.length > 0) {
    content = (
      <BufferPublishMixedNotice
        mode={sheet.publishOutcomeMode}
        channels={sheet.publishOutcomes}
        retryingChannelId={sheet.retryingChannelId}
        onRetry={(channelId) => {
          void sheet.retryFailedChannel(channelId);
        }}
        onRetryAll={() => {
          void sheet.retryAllFailedChannels();
        }}
        onClose={sheet.dismissPublishOutcomes}
      />
    );
  } else if (sheet.postError) {
    content = (
      <BufferReturnNotice
        message={sheet.postError}
        onClose={sheet.dismissPostError}
      />
    );
  } else {
    content = (
      <>
        <BufferPostFrame
          customiseActive={sheet.editSeparately}
          previewActive={sheet.viewingPreview}
        >
          {!sheet.viewingDrafts && !sheet.viewingPreview ? (
            <div
              id="buffer-post-editor-images"
              className="flex h-[42vh] min-h-0 flex-col gap-1.5 overflow-hidden sm:h-full"
            >
              <BufferPostPreview
                imageUrls={sheet.imageUrls}
                onRemoveImage={sheet.removeImageAt}
                onAddImage={sheet.openAddImagePicker}
                canAddImage={sheet.canAddImage}
              />
              <BufferFieldError message={sheet.imageError} />
            </div>
          ) : null}
          {sheet.viewingPreview ? (
            <BufferChannelPhonePreview
              items={sheet.previewItems}
              onBack={sheet.closePreview}
            />
          ) : (
            <form
              className={cn(
                "flex min-h-0 flex-col gap-5",
                sheet.pickingImage || sheet.viewingDrafts
                  ? "overflow-hidden"
                  : "overflow-y-auto",
                sheet.viewingDrafts ? "sm:col-span-2" : null,
              )}
              onSubmit={sheet.onSubmit}
              noValidate
            >
              {sheet.viewingDrafts ? (
                <BufferPostDraftsList
                  drafts={sheet.drafts}
                  pending={sheet.draftsPending}
                  failed={sheet.draftsFailed}
                  onBack={sheet.closeDrafts}
                  onOpen={sheet.hydrateFromDraft}
                  onDelete={sheet.deleteDraftFromList}
                  deletingId={sheet.deletingDraftId}
                />
              ) : sheet.pickingImage ? (
                <BufferPostImagePicker
                  empty={sheet.imageUrls.length === 0}
                  remainingSlots={sheet.remainingImageSlots}
                  onCancel={sheet.cancelImagePicker}
                  onConfirm={sheet.addImages}
                />
              ) : sheet.pickingTime ? (
                <BufferPostSchedule
                  scheduledAt={sheet.scheduledAt}
                  onCancel={sheet.cancelSchedule}
                  onDone={sheet.confirmSchedule}
                />
              ) : (
                <BufferPostDetails sheet={sheet} onClose={handleClose} />
              )}
            </form>
          )}
        </BufferPostFrame>
        <BufferPostTour spotlightHidden={tourHidden} />
        {sheet.addedMessage ? (
          <BufferConnectedNotice
            message={sheet.addedMessage}
            onDone={sheet.dismissAddedMessage}
          />
        ) : null}
        {sheet.draftSavedMessage ? (
          <BufferConnectedNotice
            key={sheet.draftSavedMessage}
            message={sheet.draftSavedMessage}
            tone="app"
            onDone={sheet.dismissDraftSavedMessage}
          />
        ) : null}
        {sheet.pendingImageUrls ? (
          <BufferDuplicateImageDialog
            imageUrls={sheet.duplicateImageUrls}
            onCancel={sheet.cancelDuplicateImage}
            onConfirm={sheet.confirmDuplicateImage}
          />
        ) : null}
        {sheet.confirmingClose ? (
          <BufferPostDirtyCloseDialog
            saving={sheet.draftSaving}
            canSave={sheet.canSaveDraft}
            onCancel={sheet.cancelDirtyClose}
            onDiscard={handleDiscardClose}
            onSave={() => {
              void sheet.saveDraftAndClose(onClose);
            }}
          />
        ) : null}
      </>
    );
  }

  if (!mounted) {
    return null;
  }

  return createPortal(content, document.body);
});
