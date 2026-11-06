export function bufferServiceDisplayName(service: string) {
  const key = service.trim().toLowerCase();

  if (key === "instagram") {
    return "Instagram";
  }

  if (key === "twitter" || key === "x") {
    return "Twitter";
  }

  if (key === "linkedin") {
    return "LinkedIn";
  }

  if (key === "facebook") {
    return "Facebook";
  }

  if (key === "tiktok") {
    return "TikTok";
  }

  if (key === "pinterest") {
    return "Pinterest";
  }

  if (key === "threads") {
    return "Threads";
  }

  if (key === "youtube") {
    return "YouTube";
  }

  if (!key) {
    return "this channel";
  }

  return key.charAt(0).toUpperCase() + key.slice(1);
}

export function bufferChannelLabel(channel: { name: string; service: string }) {
  const service = channel.service.trim().toLowerCase();

  if (service === "instagram") {
    return "Instagram";
  }

  if (service === "twitter" || service === "x") {
    return "Twitter (x)";
  }

  return channel.name;
}

export function bufferCaptionPlaceholder(service?: string | null) {
  if (!service) {
    return "Write a caption…";
  }

  return `Write a caption for ${bufferServiceDisplayName(service)}…`;
}

export function bufferChannelAddedMessage(labels: string[]) {
  if (labels.length === 0) {
    return null;
  }

  if (labels.length === 1) {
    return `${labels[0]} was added successfully`;
  }

  if (labels.length === 2) {
    return `${labels[0]} and ${labels[1]} were added successfully`;
  }

  const last = labels[labels.length - 1];

  return `${labels.slice(0, -1).join(", ")}, and ${last} were added successfully`;
}
