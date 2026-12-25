export const AGENT_MODE_COOKIE = "pakpush-agent-mode";

const AGENT_MODE_EVENT = "pakpush-agent-mode";
const listeners = new Set<() => void>();
let suppressUrlHydration = false;

function cookieSecureSuffix() {
  if (typeof location === "undefined") {
    return "";
  }

  return location.protocol === "https:" ? "; Secure" : "";
}

export function isAgentModeCookieValue(value: string | undefined) {
  return value === "1";
}

export function readPersistedAgentMode() {
  if (typeof document === "undefined") {
    return false;
  }

  return document.cookie
    .split(";")
    .map((part) => part.trim())
    .some((part) => part === `${AGENT_MODE_COOKIE}=1`);
}

export function hydratePersistedAgentModeFromUrl() {
  if (suppressUrlHydration || readPersistedAgentMode()) {
    return;
  }

  writePersistedAgentMode(true);
}

export function isAgentModeUrlHydrationSuppressed() {
  return suppressUrlHydration;
}

export function writePersistedAgentMode(on: boolean) {
  if (typeof document === "undefined") {
    return;
  }

  suppressUrlHydration = !on;

  const secure = cookieSecureSuffix();
  document.cookie = on
    ? `${AGENT_MODE_COOKIE}=1; Path=/; SameSite=Lax; Max-Age=31536000${secure}`
    : `${AGENT_MODE_COOKIE}=; Path=/; SameSite=Lax; Max-Age=0${secure}`;

  for (const listener of listeners) {
    listener();
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AGENT_MODE_EVENT));
  }
}

export function subscribePersistedAgentMode(onStoreChange: () => void) {
  listeners.add(onStoreChange);

  if (typeof window !== "undefined") {
    window.addEventListener(AGENT_MODE_EVENT, onStoreChange);
  }

  return () => {
    listeners.delete(onStoreChange);
    if (typeof window !== "undefined") {
      window.removeEventListener(AGENT_MODE_EVENT, onStoreChange);
    }
  };
}
