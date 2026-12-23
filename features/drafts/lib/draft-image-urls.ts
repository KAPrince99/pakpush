import { sharedViewFromPrepareChannels } from "@/features/buffer/lib/buffer-channel-draft";
import { prepareContentDraftPreview } from "@/features/buffer/lib/prepare-content-draft-preview";
import type { PrepareContentDraft } from "@/schemas/buffer/prepare-content-draft.schema";

export function imageUrlsFromPrepareContentDraft(
  draft: PrepareContentDraft,
): string[] {
  const view = sharedViewFromPrepareChannels(
    draft.channels,
    draft.selectedChannelIds,
  );
  if (view.imageUrls.length > 0) {
    return view.imageUrls;
  }

  const preview = prepareContentDraftPreview(draft);
  return preview.imageUrl ? [preview.imageUrl] : [];
}
