"use client";

import { useRef, type ReactNode } from "react";
import { useAgentChatStore } from "@/features/apps/store/agent-chat-store";

export function AgentChatStoreHydrator({
  initialConversationId,
  children,
}: {
  initialConversationId: string | null;
  children: ReactNode;
}) {
  const hydrated = useRef(false);

  if (!hydrated.current) {
    useAgentChatStore.getState().hydrate(initialConversationId);
    hydrated.current = true;
  }

  return children;
}
