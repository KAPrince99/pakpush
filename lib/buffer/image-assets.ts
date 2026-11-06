export const BUFFER_POST_IMAGE_LIMIT = 20;

export function bufferPublishImageKey(
  imageUrls: readonly string[],
  options?: { channelId?: string },
) {
  const base = JSON.stringify([...imageUrls].sort());
  return options?.channelId ? `${base}::${options.channelId}` : base;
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

export function bufferPostMetadata(service: string) {
  if (!isBufferInstagramService(service)) {
    return undefined;
  }

  return {
    instagram: {
      type: "post",
      shouldShareToFeed: true,
    },
  };
}
