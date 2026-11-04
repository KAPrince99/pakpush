"use client";

import { memo } from "react";
import { BufferConnectedNotice } from "@/features/buffer/components/buffer-connected-notice";
import { BufferPostDetails } from "@/features/buffer/components/buffer-post-details";
import { BufferPostFrame } from "@/features/buffer/components/buffer-post-frame";
import { BufferPostPreview } from "@/features/buffer/components/buffer-post-preview";
import { BufferPostSchedule } from "@/features/buffer/components/buffer-post-schedule";
import { BufferReturnNotice } from "@/features/buffer/components/buffer-return-notice";
import { useBufferPostSheet } from "@/hooks/buffer/use-buffer-post-sheet";

type BufferPostSheetProps = {
  imageUrls: string[];
  onClose: () => void;
};

export const BufferPostSheet = memo(function BufferPostSheet({
  imageUrls,
  onClose,
}: BufferPostSheetProps) {
  const sheet = useBufferPostSheet(imageUrls);

  if (sheet.postedMessage) {
    return <BufferConnectedNotice message={sheet.postedMessage} onDone={onClose} />;
  }

  if (sheet.postError) {
    return (
      <BufferReturnNotice message={sheet.postError} onClose={sheet.dismissPostError} />
    );
  }

  return (
    <>
      <BufferPostFrame>
        <BufferPostPreview imageUrls={imageUrls} />
        <form className="flex h-full flex-col gap-5" onSubmit={sheet.onSubmit} noValidate>
          {sheet.pickingTime ? (
            <BufferPostSchedule
              scheduledAt={sheet.scheduledAt}
              onCancel={sheet.cancelSchedule}
              onDone={sheet.confirmSchedule}
            />
          ) : (
            <BufferPostDetails sheet={sheet} onClose={onClose} />
          )}
        </form>
      </BufferPostFrame>
      {sheet.addedMessage ? (
        <BufferConnectedNotice
          message={sheet.addedMessage}
          onDone={sheet.dismissAddedMessage}
        />
      ) : null}
    </>
  );
});
