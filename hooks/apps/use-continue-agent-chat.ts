"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { upsertConversationToolPart } from "@/features/apps/lib/agent-task-cards";
import { postAgentContinueStream } from "@/hooks/apps/agent-chat-request";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import { agentChatKeys } from "@/lib/query/keys";
import type { AgentChatResponse } from "@/schemas/agent/agent-chat.schema";
import type {
  AgentConversationDetail,
  AgentConversationSummary,
} from "@/schemas/agent/agent-conversation.schema";

export function useContinueAgentChat() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (conversationId: string) => {
      await queryClient.cancelQueries({
        queryKey: agentChatKeys.detail(conversationId),
      });
      const pendingAssistantId = crypto.randomUUID();
      return postAgentContinueStream(conversationId, (event) => {
        if (
          event.type !== "status" &&
          event.type !== "job" &&
          event.type !== "tool"
        ) {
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
            if (event.type === "tool") {
              return {
                ...current,
                messages: upsertConversationToolPart(
                  current.messages,
                  event,
                  pendingAssistantId,
                ),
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
      const pendingAssistant = [...priorMessages]
        .reverse()
        .find(
          (message) =>
            message.role === "assistant" && message.content.length === 0,
        );
      const savedMessages = priorMessages.filter(
        (message) => message.id !== pendingAssistant?.id,
      );
      const hasAssistantMessage = savedMessages.some(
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
            ...savedMessages,
            ...(hasAssistantMessage
              ? []
              : [
                  {
                    id: pendingAssistant?.id ?? crypto.randomUUID(),
                    role: "assistant" as const,
                    content: data.reply,
                    createdAt: new Date().toISOString(),
                    parts: pendingAssistant?.parts ?? [],
                  },
                ]),
          ],
        },
      );

      queryClient.setQueryData<AgentConversationSummary[]>(
        agentChatKeys.list(),
        (current) => [
          {
            id: data.conversationId,
            title: data.title,
            updatedAt: new Date().toISOString(),
          },
          ...(current ?? []).filter((item) => item.id !== data.conversationId),
        ],
      );

      void queryClient.invalidateQueries({
        queryKey: agentChatKeys.detail(data.conversationId),
      });
      void queryClient.invalidateQueries({
        queryKey: agentChatKeys.list(),
      });
      invalidateUsageSummary(queryClient);
    },
  });
}
