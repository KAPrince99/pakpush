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
    staleTime: Infinity,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    structuralSharing: (previous, incoming) => {
      const previousDetail = previous as AgentConversationDetail | undefined;
      const nextDetail = incoming as AgentConversationDetail;
      const pendingAssistant = previousDetail?.messages.find(
        (message) =>
          message.role === "assistant" &&
          message.content.length === 0 &&
          message.parts.length > 0,
      );
      const previousSavedAssistants =
        previousDetail?.messages.filter(
          (message) => message.role === "assistant" && message.content.length > 0,
        ).length ?? 0;
      const nextAssistants = nextDetail.messages.filter(
        (message) => message.role === "assistant",
      ).length;
      const merged =
        pendingAssistant &&
        nextAssistants <= previousSavedAssistants &&
        !nextDetail.messages.some((message) => message.id === pendingAssistant.id)
          ? {
              ...nextDetail,
              messages: [...nextDetail.messages, pendingAssistant],
            }
          : nextDetail;
      if (previousDetail?.activityText && merged.activityText == null) {
        return {
          ...merged,
          activityText: previousDetail.activityText,
        };
      }
      return merged;
    },
    queryFn: async () =>
      agentConversationDetailSchema.parse(
        await fetchAgentChatData(
          `/api/v1/agent/conversations/${conversationId}`,
        ),
      ),
  });
}
