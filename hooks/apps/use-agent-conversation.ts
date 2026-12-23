"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchAgentChatData } from "@/hooks/apps/agent-chat-request";
import { agentChatKeys } from "@/lib/query/keys";
import {
  agentConversationDetailSchema,
  type AgentConversationDetail,
} from "@/schemas/agent/agent-conversation.schema";

export function useAgentConversation(conversationId: string | null) {
  return useQuery({
    queryKey: agentChatKeys.detail(conversationId ?? "none"),
    enabled: conversationId !== null,
    structuralSharing: (previous, incoming) => {
      const previousDetail = previous as AgentConversationDetail | undefined;
      const nextDetail = incoming as AgentConversationDetail;
      if (previousDetail?.activityText && nextDetail.activityText == null) {
        return {
          ...nextDetail,
          activityText: previousDetail.activityText,
        };
      }
      return nextDetail;
    },
    queryFn: async () =>
      agentConversationDetailSchema.parse(
        await fetchAgentChatData(
          `/api/v1/agent/conversations/${conversationId}`,
        ),
      ),
  });
}
