import type { BufferChannelDraft } from "@/features/buffer/lib/buffer-channel-draft";
import type { PreparedBufferPost } from "@/schemas/buffer/prepared-content.schema";

/** Build one prepared post per selected channel from sheet drafts. */
export function buildPreparedContentPosts(input: {
  selectedChannelIds: readonly string[];
  draftsByChannelId: Record<string, BufferChannelDraft>;
  sharedView: BufferChannelDraft;
  editSeparately: boolean;
}): PreparedBufferPost[] {
  const posts: PreparedBufferPost[] = [];

  for (const channelId of input.selectedChannelIds) {
    const draft = input.editSeparately
      ? (input.draftsByChannelId[channelId] ?? input.sharedView)
      : input.sharedView;

    const scheduled = draft.mode === "schedule";
    posts.push({
      channelId,
      imageUrls: [...draft.imageUrls],
      caption: draft.caption,
      format: draft.format === "story" ? "story" : "post",
      mode: draft.mode,
      scheduledAt:
        scheduled && draft.scheduledAt
          ? new Date(draft.scheduledAt).toISOString()
          : undefined,
    });
  }

  return posts;
}
