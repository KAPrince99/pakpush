export const AGENT_CHAT_COOKIE = "pakpush-agent-chat";

function cookieSecureSuffix() {
  if (typeof location === "undefined") {
    return "";
  }

  return location.protocol === "https:" ? "; Secure" : "";
}

export function isAgentChatCookieValue(value: string | undefined) {
  return Boolean(
    value &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        value,
      ),
  );
}

export function readPersistedAgentChatId() {
  if (typeof document === "undefined") {
    return null;
  }

  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${AGENT_CHAT_COOKIE}=`));

  if (!match) {
    return null;
  }

  const value = decodeURIComponent(match.slice(AGENT_CHAT_COOKIE.length + 1));
  return isAgentChatCookieValue(value) ? value : null;
}

export function writePersistedAgentChatId(conversationId: string | null) {
  if (typeof document === "undefined") {
    return;
  }

  const secure = cookieSecureSuffix();
  document.cookie = conversationId
    ? `${AGENT_CHAT_COOKIE}=${encodeURIComponent(conversationId)}; Path=/; SameSite=Lax; Max-Age=31536000${secure}`
    : `${AGENT_CHAT_COOKIE}=; Path=/; SameSite=Lax; Max-Age=0${secure}`;
}
