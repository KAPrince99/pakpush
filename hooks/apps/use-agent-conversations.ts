"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchAgentChatData } from "@/hooks/apps/agent-chat-request";
import { agentChatKeys } from "@/lib/query/keys";
import { agentConversationListSchema } from "@/schemas/agent/agent-conversation.schema";

export function useAgentConversations(enabled = true) {
  return useQuery({
    queryKey: agentChatKeys.list(),
    enabled,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    queryFn: async () =>
      agentConversationListSchema.parse(
        await fetchAgentChatData("/api/v1/agent/conversations"),
      ),
  });
}
