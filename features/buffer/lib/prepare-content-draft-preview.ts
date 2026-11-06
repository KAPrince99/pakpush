import {
  PREPARE_CONTENT_SHARED_CHANNEL_KEY,
} from "@/features/buffer/lib/buffer-channel-draft";
import type { PrepareContentDraft } from "@/schemas/buffer/prepare-content-draft.schema";

export function prepareContentDraftPreview(draft: PrepareContentDraft) {
  const orderedIds = [
    ...draft.selectedChannelIds,
    PREPARE_CONTENT_SHARED_CHANNEL_KEY,
    ...Object.keys(draft.channels),
  ];

  let imageUrl: string | null = null;
  let caption = "";

  for (const id of orderedIds) {
    const channel = draft.channels[id];
    if (!channel) {
      continue;
    }

    if (!imageUrl && channel.imageUrls[0]) {
      imageUrl = channel.imageUrls[0] ?? null;
    }

    if (!caption && channel.caption.trim()) {
      caption = channel.caption.trim();
    }

    if (imageUrl && caption) {
      break;
    }
  }

  return {
    imageUrl,
    caption,
    channelCount: draft.selectedChannelIds.length,
  };
}
