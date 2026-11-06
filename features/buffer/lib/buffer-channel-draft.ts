export type BufferChannelPostFormat = "post" | "reel" | "story";

export type BufferChannelDraft = {
  imageUrls: string[];
  caption: string;
  format: BufferChannelPostFormat;
  music: boolean;
  firstComment: string;
  collaborators: string;
  mode: "queue" | "schedule";
  scheduledAt: string;
};

export function createBufferChannelDraft(
  partial?: Partial<BufferChannelDraft>,
): BufferChannelDraft {
  return {
    imageUrls: partial?.imageUrls ? [...partial.imageUrls] : [],
    caption: partial?.caption ?? "",
    format: partial?.format ?? "post",
    music: partial?.music ?? false,
    firstComment: partial?.firstComment ?? "",
    collaborators: partial?.collaborators ?? "",
    mode: partial?.mode ?? "queue",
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
