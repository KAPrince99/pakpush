"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postAgentContinueStream } from "@/hooks/apps/agent-chat-request";
import { agentChatKeys } from "@/lib/query/keys";
import type { AgentChatResponse } from "@/schemas/agent/agent-chat.schema";
import type { AgentConversationDetail } from "@/schemas/agent/agent-conversation.schema";

export function useContinueAgentChat() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (conversationId: string) => {
      await queryClient.cancelQueries({
        queryKey: agentChatKeys.detail(conversationId),
      });
      return postAgentContinueStream(conversationId, (event) => {
        if (event.type !== "status" && event.type !== "job") {
          return;
        }

        queryClient.setQueryData<AgentConversationDetail>(
          agentChatKeys.detail(conversationId),
          (current) => {
            if (!current) {
              return current;
            }
            if (event.type === "job") {
              return {
                ...current,
                jobId: event.jobId,
                jobStatus: "processing",
                activityText: "Creating the on-model image",
              };
            }
            return { ...current, activityText: event.text };
          },
        );
      });
    },
    onSuccess: (data: AgentChatResponse) => {
      const existing = queryClient.getQueryData<AgentConversationDetail>(
        agentChatKeys.detail(data.conversationId),
      );
      const priorMessages = existing?.messages ?? [];
      const hasAssistantMessage = priorMessages.some(
        (message) =>
          message.role === "assistant" && message.content === data.reply,
      );

      queryClient.setQueryData<AgentConversationDetail>(
        agentChatKeys.detail(data.conversationId),
        {
          id: data.conversationId,
          title: data.title,
          jobId: existing?.jobId ?? null,
          jobStatus: existing?.jobStatus ?? "completed",
          jobError: existing?.jobError ?? null,
          draftId: data.draftId,
          activityText: data.draftId
            ? "Completed"
            : (existing?.activityText ?? null),
          draft: data.draft,
          messages: [
            ...priorMessages,
            ...(hasAssistantMessage
              ? []
              : [
                  {
                    id: crypto.randomUUID(),
                    role: "assistant" as const,
                    content: data.reply,
                    createdAt: new Date().toISOString(),
                  },
                ]),
          ],
        },
      );

      void queryClient.invalidateQueries({
        queryKey: agentChatKeys.detail(data.conversationId),
      });
    },
  });
}
