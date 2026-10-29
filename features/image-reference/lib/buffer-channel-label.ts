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
