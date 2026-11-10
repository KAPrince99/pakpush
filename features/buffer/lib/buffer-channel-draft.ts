import type { PrepareContentDraftChannel } from "@/schemas/buffer/prepare-content-draft.schema";

/** Internal key when a draft has images/captions but no selected channels yet. */
export const PREPARE_CONTENT_SHARED_CHANNEL_KEY = "__shared__";

export type BufferChannelPostFormat = "post" | "story";

function normalizeBufferChannelPostFormat(
  value: string | undefined,
): BufferChannelPostFormat {
  return value === "story" ? "story" : "post";
}

export type BufferChannelDraft = {
  imageUrls: string[];
  caption: string;
  format: BufferChannelPostFormat;
  music: boolean;
  firstComment: string;
  collaborators: string;
  mode: "now" | "schedule";
  scheduledAt: string;
};

export function createBufferChannelDraft(
  partial?: Partial<BufferChannelDraft>,
): BufferChannelDraft {
  return {
    imageUrls: partial?.imageUrls ? [...partial.imageUrls] : [],
    caption: partial?.caption ?? "",
    format: normalizeBufferChannelPostFormat(partial?.format),
    music: partial?.music ?? false,
    firstComment: partial?.firstComment ?? "",
    collaborators: partial?.collaborators ?? "",
    mode: partial?.mode === "schedule" ? "schedule" : "now",
    scheduledAt: partial?.scheduledAt ?? "",
  };
}

export function cloneBufferChannelDraft(
  draft: BufferChannelDraft,
): BufferChannelDraft {
  return createBufferChannelDraft(draft);
}

/** Caption text keyed by Buffer channel id. */
export function captionsByChannelIdFromDrafts(
  drafts: Record<string, BufferChannelDraft>,
): Record<string, string> {
  const captions: Record<string, string> = {};
  for (const [channelId, draft] of Object.entries(drafts)) {
    captions[channelId] = draft.caption;
  }
  return captions;
}

export function bufferChannelDraftFromPrepare(
  channel: PrepareContentDraftChannel,
): BufferChannelDraft {
  return createBufferChannelDraft({
    ...channel,
    format: normalizeBufferChannelPostFormat(channel.format),
  });
}

export function prepareChannelFromBufferDraft(
  draft: BufferChannelDraft,
): PrepareContentDraftChannel {
  return {
    imageUrls: [...draft.imageUrls],
    caption: draft.caption,
    format: draft.format,
    music: draft.music,
    firstComment: draft.firstComment,
    collaborators: draft.collaborators,
    mode: draft.mode,
    scheduledAt: draft.scheduledAt,
  };
}

/** Snapshot sheet drafts for Save as draft (includes selected + retained). */
export function snapshotPrepareContentChannels(
  draftsByChannelId: Record<string, BufferChannelDraft>,
  selectedChannelIds: string[],
  sharedView: BufferChannelDraft,
  editSeparately: boolean,
): Record<string, PrepareContentDraftChannel> {
  const channels: Record<string, PrepareContentDraftChannel> = {};

  for (const [channelId, draft] of Object.entries(draftsByChannelId)) {
    channels[channelId] = prepareChannelFromBufferDraft(draft);
  }

  if (editSeparately) {
    for (const channelId of selectedChannelIds) {
      if (!channels[channelId]) {
        channels[channelId] = prepareChannelFromBufferDraft(sharedView);
      }
    }
    return channels;
  }

  const shared = prepareChannelFromBufferDraft(sharedView);
  if (selectedChannelIds.length === 0) {
    channels[PREPARE_CONTENT_SHARED_CHANNEL_KEY] = shared;
    return channels;
  }

  for (const channelId of selectedChannelIds) {
    channels[channelId] = shared;
  }
  return channels;
}

export function draftsByChannelIdFromPrepare(
  channels: Record<string, PrepareContentDraftChannel>,
): Record<string, BufferChannelDraft> {
  const drafts: Record<string, BufferChannelDraft> = {};
  for (const [channelId, channel] of Object.entries(channels)) {
    if (channelId === PREPARE_CONTENT_SHARED_CHANNEL_KEY) {
      continue;
    }
    drafts[channelId] = bufferChannelDraftFromPrepare(channel);
  }
  return drafts;
}

export function sharedViewFromPrepareChannels(
  channels: Record<string, PrepareContentDraftChannel>,
  selectedChannelIds: string[],
): BufferChannelDraft {
  const shared = channels[PREPARE_CONTENT_SHARED_CHANNEL_KEY];
  if (shared) {
    return bufferChannelDraftFromPrepare(shared);
  }

  const firstSelected = selectedChannelIds
    .map((id) => channels[id])
    .find(Boolean);
  if (firstSelected) {
    return bufferChannelDraftFromPrepare(firstSelected);
  }

  const first = Object.values(channels)[0];
  return first
    ? bufferChannelDraftFromPrepare(first)
    : createBufferChannelDraft();
}
