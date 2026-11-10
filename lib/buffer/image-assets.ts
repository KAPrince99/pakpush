export const BUFFER_POST_IMAGE_LIMIT = 20;
export const BUFFER_STORY_IMAGE_LIMIT = 10;

export type BufferPublishFormat = "post" | "story";

export function bufferPublishImageKey(
  imageUrls: readonly string[],
  options?: { channelId?: string; format?: BufferPublishFormat },
) {
  const base = JSON.stringify([...imageUrls].sort());
  const parts = [base];

  if (options?.channelId) {
    parts.push(options.channelId);
  }

  if (options?.format === "story") {
    parts.push("story");
  }

  return parts.length === 1 ? base : parts.join("::");
}

export function bufferImageAssets(imageUrls: readonly string[]) {
  return imageUrls.map((url) => ({ image: { url } }));
}

export function bufferKeptEveryImage(input: {
  sent: number;
  attached: number | null;
}) {
  if (input.attached == null) {
    return true;
  }

  return input.attached === input.sent;
}

export function isBufferInstagramService(service: string) {
  return service.trim().toLowerCase() === "instagram";
}

export function bufferPostMetadata(
  service: string,
  format: BufferPublishFormat = "post",
) {
  if (!isBufferInstagramService(service)) {
    return undefined;
  }

  if (format === "story") {
    return {
      instagram: {
        type: "story" as const,
        shouldShareToFeed: false,
      },
    };
  }

  return {
    instagram: {
      type: "post" as const,
      shouldShareToFeed: true,
    },
  };
}
