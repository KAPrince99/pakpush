const CAPTION_REQUEST =
  /\b(captions?|posts?|posting|drafts?|buyers?)\b/i;

export function sellerAskedForCaption(message: string) {
  return CAPTION_REQUEST.test(message);
}

export function lastUserMessage(
  messages: Array<{ role: string; content: string }>,
) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message?.role === "user" && message.content.trim()) {
      return message.content.trim();
    }
  }

  return null;
}

export function conversationHasCaption(
  messages: Array<{ parts?: Array<{ type: string; name?: string; status?: string }> }>,
) {
  return messages.some((message) =>
    (message.parts ?? []).some(
      (part) =>
        part.type === "tool" &&
        part.name === "generate_caption" &&
        part.status === "ok",
    ),
  );
}
