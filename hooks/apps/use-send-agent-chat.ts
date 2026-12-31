"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAgentChatStore } from "@/features/apps/store/agent-chat-store";
import { postAgentChatStream } from "@/hooks/apps/agent-chat-request";
import { agentChatKeys } from "@/lib/query/keys";
import { upsertConversationToolPart } from "@/features/apps/lib/agent-task-cards";
import { invalidateUsageSummary } from "@/hooks/usage/invalidate-usage-summary";
import type { AgentChatResponse } from "@/schemas/agent/agent-chat.schema";
import type { AgentConversationDetail } from "@/schemas/agent/agent-conversation.schema";
import type { AgentConversationSummary } from "@/schemas/agent/agent-conversation.schema";

export type SendAgentChatInput = {
  message: string;
  conversationId: string | null;
};

function seedConversationDetail(
  queryClient: ReturnType<typeof useQueryClient>,
  data: {
    conversationId: string;
    title: string;
    message: string;
  },
) {
  const existing = queryClient.getQueryData<AgentConversationDetail>(
    agentChatKeys.detail(data.conversationId),
  );
  if (existing) {
    return;
  }

  queryClient.setQueryData<AgentConversationDetail>(
    agentChatKeys.detail(data.conversationId),
    {
      id: data.conversationId,
      title: data.title,
      jobId: null,
      jobStatus: null,
      jobError: null,
      draftId: null,
      activityText: null,
      draft: null,
      messages: [
        {
          id: crypto.randomUUID(),
          role: "user",
          content: data.message,
          createdAt: new Date().toISOString(),
          parts: [],
        },
      ],
    },
  );
}

export function useSendAgentChat() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: SendAgentChatInput) => {
      const pendingAssistantId = crypto.randomUUID();
      return postAgentChatStream(input, (event) => {
        if (event.type === "meta") {
          useAgentChatStore.getState().setConversationId(event.conversationId);
          seedConversationDetail(queryClient, {
            conversationId: event.conversationId,
            title: event.title,
            message: input.message,
          });
          queryClient.setQueryData<AgentConversationSummary[]>(
            agentChatKeys.list(),
            (current) => [
              {
                id: event.conversationId,
                title: event.title,
                updatedAt: new Date().toISOString(),
              },
              ...(current ?? []).filter((item) => item.id !== event.conversationId),
            ],
          );
          return;
        }

        if (
          event.type === "status" ||
          event.type === "job" ||
          event.type === "tool"
        ) {
          const conversationId =
            useAgentChatStore.getState().conversationId ?? input.conversationId;
          if (!conversationId) {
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
        }
      });
    },
    onMutate: async (input) => {
      if (!input.conversationId) {
        return { previous: undefined, conversationId: null };
      }

      await queryClient.cancelQueries({
        queryKey: agentChatKeys.detail(input.conversationId),
      });
      const previous = queryClient.getQueryData<AgentConversationDetail>(
        agentChatKeys.detail(input.conversationId),
      );

      if (previous) {
        queryClient.setQueryData<AgentConversationDetail>(
          agentChatKeys.detail(input.conversationId),
          {
            ...previous,
            messages: [
              ...previous.messages,
              {
                id: crypto.randomUUID(),
                role: "user",
                content: input.message,
                createdAt: new Date().toISOString(),
                parts: [],
              },
            ],
          },
        );
      }

      return { previous, conversationId: input.conversationId };
    },
    onError: (_error, _input, context) => {
      if (context?.conversationId && context.previous) {
        queryClient.setQueryData(
          agentChatKeys.detail(context.conversationId),
          context.previous,
        );
      }
    },
    onSuccess: (data: AgentChatResponse, input) => {
      const now = new Date().toISOString();
      const existing = queryClient.getQueryData<AgentConversationDetail>(
        agentChatKeys.detail(data.conversationId),
      );
      const priorMessages =
        existing?.messages ??
        (input.conversationId
          ? (queryClient.getQueryData<AgentConversationDetail>(
              agentChatKeys.detail(input.conversationId),
            )?.messages ?? [])
          : []);
      const hasUserMessage = priorMessages.some(
        (message) =>
          message.role === "user" && message.content === input.message,
      );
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
          jobStatus: existing?.jobStatus ?? null,
          jobError: existing?.jobError ?? null,
          draftId: data.draftId,
          activityText: existing?.activityText ?? null,
          draft: data.draft,
          messages: [
            ...savedMessages,
            ...(hasUserMessage
              ? []
              : [
                  {
                    id: crypto.randomUUID(),
                    role: "user" as const,
                    content: input.message,
                    createdAt: now,
                    parts: [],
                  },
                ]),
            ...(hasAssistantMessage
              ? []
              : [
                  {
                    id: pendingAssistant?.id ?? crypto.randomUUID(),
                    role: "assistant" as const,
                    content: data.reply,
                    createdAt: now,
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
            updatedAt: now,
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
