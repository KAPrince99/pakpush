export function isCancellableScheduledPublish(input: {
  mode: "now" | "schedule";
  scheduledAt: string | null | undefined;
  bufferPostId: string | null | undefined;
  now?: number;
}) {
  if (input.mode !== "schedule") {
    return false;
  }
  if (!input.bufferPostId || !input.scheduledAt) {
    return false;
  }
  const due = Date.parse(input.scheduledAt);
  if (Number.isNaN(due)) {
    return false;
  }
  return due > (input.now ?? Date.now());
}
