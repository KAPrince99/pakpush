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
