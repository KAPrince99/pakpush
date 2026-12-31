"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchAgentChatData } from "@/hooks/apps/agent-chat-request";
import { agentChatKeys } from "@/lib/query/keys";
import type { AgentConversationSummary } from "@/schemas/agent/agent-conversation.schema";

export function useDeleteAgentConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (conversationId: string) => {
      const data = await fetchAgentChatData(
        `/api/v1/agent/conversations/${conversationId}`,
        { method: "DELETE" },
      );
      return data as { id: string };
    },
    onSuccess: ({ id }) => {
      queryClient.setQueryData<AgentConversationSummary[]>(
        agentChatKeys.list(),
        (current) =>
          current ? current.filter((conversation) => conversation.id !== id) : [],
      );
      queryClient.removeQueries({ queryKey: agentChatKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: agentChatKeys.list() });
    },
  });
}
