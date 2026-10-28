import { safeEqual } from "@/lib/buffer/oauth";

export function classifyBufferReturnTicket(input: {
  state: string;
  storedState?: string;
  codeVerifier?: string;
  storedUserId?: string;
  currentUserId: string;
}) {
  if (!input.storedState || !input.codeVerifier || !input.storedUserId) {
    return "expired" as const;
  }

  if (
    !safeEqual(input.state, input.storedState) ||
    !safeEqual(input.currentUserId, input.storedUserId)
  ) {
    return "mismatch" as const;
  }

  return "ok" as const;
}
