import type { BufferChannelDraft } from "@/features/buffer/lib/buffer-channel-draft";
import { bufferServiceDisplayName } from "@/features/buffer/lib/buffer-channel-label";
import { buildPreparedContentPosts } from "@/features/buffer/lib/prepared-content";

export type BufferChannelPreviewService =
  | "instagram"
  | "facebook"
  | "linkedin"
  | "twitter"
  | "threads"
  | "tiktok"
  | "pinterest"
  | "youtube"
  | "generic";

export type ChannelPhonePreviewModel = {
  channelId: string;
  service: string;
  previewService: BufferChannelPreviewService;
  channelName: string;
  serviceLabel: string;
  handle: string;
  avatarUrl?: string | null;
  caption: string;
  imageUrls: string[];
  format: "post" | "story";
};

const SERVICE_MAP: Record<string, BufferChannelPreviewService> = {
  instagram: "instagram",
  facebook: "facebook",
  linkedin: "linkedin",
  twitter: "twitter",
  x: "twitter",
  threads: "threads",
  tiktok: "tiktok",
  pinterest: "pinterest",
  youtube: "youtube",
};

export function normalizeBufferPreviewService(
  service: string,
): BufferChannelPreviewService {
  return SERVICE_MAP[service.trim().toLowerCase()] ?? "generic";
}

export function bufferPreviewHandle(name: string) {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 24);

  return slug || "account";
}

export function resolveChannelPreviewModels(input: {
  channels: readonly {
    id: string;
    name: string;
    service: string;
    avatar?: string | null;
  }[];
  selectedChannelIds: readonly string[];
  draftsByChannelId: Record<string, BufferChannelDraft>;
  sharedView: BufferChannelDraft;
  editSeparately: boolean;
}): ChannelPhonePreviewModel[] {
  const posts = buildPreparedContentPosts({
    selectedChannelIds: input.selectedChannelIds,
    draftsByChannelId: input.draftsByChannelId,
    sharedView: input.sharedView,
    editSeparately: input.editSeparately,
  });

  if (posts.length === 0) {
    return [];
  }

  const byId = new Map(input.channels.map((channel) => [channel.id, channel]));
  const items: ChannelPhonePreviewModel[] = [];

  for (const post of posts) {
    const channel = byId.get(post.channelId);
    if (!channel) {
      continue;
    }

    items.push({
      channelId: channel.id,
      service: channel.service,
      previewService: normalizeBufferPreviewService(channel.service),
      channelName: channel.name,
      serviceLabel: bufferServiceDisplayName(channel.service),
      handle: bufferPreviewHandle(channel.name),
      avatarUrl: channel.avatar,
      caption: post.caption,
      imageUrls: post.imageUrls,
      format: post.format === "story" ? "story" : "post",
    });
  }

  return items;
}
