"use client";

import { BufferConnectedNotice } from "@/features/buffer/components/buffer-connected-notice";
import { BufferGuide } from "@/features/buffer/components/buffer-guide";
import { BufferHandoffNotice } from "@/features/buffer/components/buffer-handoff-notice";
import { BufferPostSheet } from "@/features/buffer/components/buffer-post-sheet";
import { BufferReturnNotice } from "@/features/buffer/components/buffer-return-notice";
import {
  BUFFER_CHANNELS_ACTION,
  BUFFER_CHANNELS_INTRO,
  BUFFER_CHANNELS_STEPS,
  BUFFER_CHANNELS_TITLE,
  BUFFER_CHECK_MESSAGE,
  BUFFER_CONNECT_ACTION,
  BUFFER_CONNECT_INTRO,
  BUFFER_CONNECT_STEPS,
  BUFFER_CONNECT_TITLE,
  BUFFER_NEW_TAB_NOTE,
  BUFFER_STILL_CONNECTED_MESSAGE,
  BUFFER_TAB_BLOCKED,
} from "@/features/buffer/constants";
import { bufferReturnMessage } from "@/features/buffer/lib/buffer-return";
import type { BufferHandoff } from "@/hooks/buffer/use-buffer-handoff";

type BufferToolbarNoticesProps = {
  handoff: BufferHandoff;
  postImageUrls: string[] | null;
};

export function BufferToolbarNotices({
  handoff,
  postImageUrls,
}: BufferToolbarNoticesProps) {
  const { shownReturn, handoffPhase, guide } = handoff;

  return (
    <>
      {shownReturn === "denied" ||
      shownReturn === "error" ||
      shownReturn === "expired" ||
      shownReturn === "mismatch" ? (
        <BufferReturnNotice
          message={bufferReturnMessage(shownReturn)}
          onClose={handoff.dismissReturn}
        />
      ) : null}
      {shownReturn === "still" ? (
        <BufferReturnNotice
          message={BUFFER_STILL_CONNECTED_MESSAGE}
          onClose={handoff.dismissReturn}
          error={false}
        />
      ) : null}
      {handoff.showCheckNotice ? (
        <BufferReturnNotice
          message={BUFFER_CHECK_MESSAGE}
          onClose={handoff.dismissCheck}
        />
      ) : null}
      {shownReturn === "connected" ? (
        <BufferConnectedNotice onDone={handoff.dismissReturn} />
      ) : null}
      {handoffPhase === "checking" || handoffPhase === "waiting" ? (
        <BufferHandoffNotice
          phase={handoffPhase}
          onCheck={handoff.checkHandoff}
          onClose={handoff.closeHandoff}
        />
      ) : null}
      {guide === "connect" ? (
        <BufferGuide
          title={BUFFER_CONNECT_TITLE}
          intro={BUFFER_CONNECT_INTRO}
          steps={BUFFER_CONNECT_STEPS}
          actionLabel={BUFFER_CONNECT_ACTION}
          note={BUFFER_NEW_TAB_NOTE}
          blocked={handoff.tabBlocked}
          blockedMessage={BUFFER_TAB_BLOCKED}
          onClose={handoff.closeGuide}
          onAction={handoff.openConnectTab}
        />
      ) : null}
      {guide === "channels" ? (
        <BufferGuide
          title={BUFFER_CHANNELS_TITLE}
          intro={BUFFER_CHANNELS_INTRO}
          steps={BUFFER_CHANNELS_STEPS}
          actionLabel={BUFFER_CHANNELS_ACTION}
          note={BUFFER_NEW_TAB_NOTE}
          blocked={handoff.tabBlocked}
          blockedMessage={BUFFER_TAB_BLOCKED}
          onClose={handoff.closeGuide}
          onAction={handoff.openChannelsTab}
        />
      ) : null}
      {handoff.postOpen && postImageUrls ? (
        <BufferPostSheet
          imageUrls={postImageUrls}
          onClose={handoff.closePostSheet}
        />
      ) : null}
    </>
  );
}
