"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import { isGenerationActive } from "@/features/generations/utils";
import {
  conversationHasCaption,
  lastUserMessage,
  sellerAskedForCaption,
} from "@/lib/agent/caption-request";
import { agentOnModelJobId } from "@/lib/agent/tool-cards";
import { agentChatKeys, onModelGenerationKeys } from "@/lib/query/keys";
import type { AgentConversationDetail } from "@/schemas/agent/agent-conversation.schema";
import type { AgentToolPart } from "@/schemas/agent/agent-chat.schema";
import { useAgentChatStore } from "@/features/apps/store/agent-chat-store";
import { useShellAgentMode } from "@/hooks/apps/use-shell-agent-mode";
import { useAgentConversation } from "@/hooks/apps/use-agent-conversation";
import { useContinueAgentChat } from "@/hooks/apps/use-continue-agent-chat";
import { useSendAgentChat } from "@/hooks/apps/use-send-agent-chat";
import { useOnModelGeneration } from "@/hooks/on-model-generations/use-on-model-generation";
import { useInvalidateLibraryOnSettle } from "@/hooks/library/use-invalidate-library-on-settle";
import { useInvalidateUsageOnSettle } from "@/hooks/usage/use-invalidate-usage-on-settle";
import { AppError } from "@/lib/errors";
import type { PrepareContentDraft } from "@/schemas/buffer/prepare-content-draft.schema";

const CREATING_ON_MODEL = "Creating the on-model image";
const ON_MODEL_CREATED = "On-model image created";
const JOB_FAILED_FALLBACK = "The on-model image could not be created.";

function errorMessage(error: unknown, fallback: string) {
  return error instanceof AppError ? error.message : fallback;
}

function lookJobIdFromConversation(
  conversation: AgentConversationDetail | undefined,
) {
  if (!conversation) {
    return null;
  }

  if (conversation.jobId) {
    return conversation.jobId;
  }

  const cards = conversation.messages.flatMap((message) =>
    message.parts.filter((part): part is AgentToolPart => part.type === "tool"),
  );

  for (const card of [...cards].reverse()) {
    const jobId = agentOnModelJobId(card, cards);
    if (jobId) {
      return jobId;
    }
  }

  return null;
}

export function useAgentChat() {
  const { agentMode } = useShellAgentMode();
  const queryClient = useQueryClient();
  const conversationId = useAgentChatStore((state) => state.conversationId);
  const setConversationId = useAgentChatStore((state) => state.setConversationId);
  const sendMutation = useSendAgentChat();
  const continueMutation = useContinueAgentChat();
  const continuedJobId = useRef<string | null>(null);
  const refreshedJobId = useRef<string | null>(null);
  const conversationQuery = useAgentConversation(
    agentMode ? conversationId : null,
  );
  const jobId = lookJobIdFromConversation(conversationQuery.data);
  const generationQuery = useOnModelGeneration(agentMode ? jobId : null);
  const openedLookKey = useRef<string | null>(null);
  const lookGone =
    Boolean(jobId) &&
    generationQuery.isSuccess === true &&
    generationQuery.data === null;
  const jobStatus = lookGone
    ? null
    : (generationQuery.data?.status ?? conversationQuery.data?.jobStatus ?? null);
  useInvalidateUsageOnSettle(
    agentMode ? jobId : null,
    agentMode ? jobStatus : null,
  );
  useInvalidateLibraryOnSettle(
    agentMode ? jobId : null,
    agentMode ? jobStatus : null,
  );
  const conversationMessages = conversationQuery.data?.messages ?? [];
  const sellerMessage = lastUserMessage(conversationMessages);
  const hasCaption = conversationHasCaption(conversationMessages);
  const continueChat = continueMutation.mutateAsync;
  const continuePending = continueMutation.isPending;
  useEffect(() => {
    if (!agentMode || !conversationId || !jobId) {
      openedLookKey.current = null;
      return;
    }

    const lookKey = `${conversationId}:${jobId}`;
    if (openedLookKey.current === lookKey) {
      return;
    }

    openedLookKey.current = lookKey;
    void queryClient.invalidateQueries({
      queryKey: onModelGenerationKeys.detail(jobId),
    });
  }, [agentMode, conversationId, jobId, queryClient]);
  useEffect(() => {
    if (!conversationId) {
      return;
    }
    const status = generationQuery.data?.status;
    if (status === "completed" || status === "failed") {
      if (jobId && refreshedJobId.current !== jobId) {
        refreshedJobId.current = jobId;
        void queryClient.invalidateQueries({
          queryKey: agentChatKeys.detail(conversationId),
        });
      }
      const shouldContinueCaption =
        status === "completed" &&
        Boolean(jobId) &&
        Boolean(sellerMessage) &&
        sellerAskedForCaption(sellerMessage ?? "") &&
        !hasCaption &&
        !sendMutation.isPending &&
        !continuePending &&
        continuedJobId.current !== jobId;
      if (shouldContinueCaption && jobId) {
        continuedJobId.current = jobId;
        void continueChat(conversationId).catch(() => {
          continuedJobId.current = null;
        });
      }
    }
  }, [
    continueChat,
    continuePending,
    conversationId,
    generationQuery.data?.status,
    hasCaption,
    jobId,
    queryClient,
    sellerMessage,
    sendMutation.isPending,
  ]);
  const jobError =
    generationQuery.data?.error ?? conversationQuery.data?.jobError ?? null;

  const sendMessage = useCallback(
    async (text: string): Promise<PrepareContentDraft | null> => {
      const trimmed = text.trim();
      if (!trimmed || sendMutation.isPending) {
        return null;
      }

      try {
        const data = await sendMutation.mutateAsync({
          message: trimmed,
          conversationId,
        });
        setConversationId(data.conversationId);
        return data.draft;
      } catch {
        return null;
      }
    },
    [conversationId, sendMutation, setConversationId],
  );

  const savedMessages = (conversationQuery.data?.messages ?? []).map(
    (message) => ({
      id: message.id,
      role: message.role,
      content: message.content,
      parts: message.parts ?? [],
    }),
  );
  const pendingMessage = sendMutation.variables?.message;
  const messages =
    !conversationId && sendMutation.isPending && pendingMessage
      ? [
          ...savedMessages,
          {
            id: "optimistic-user",
            role: "user" as const,
            content: pendingMessage,
            parts: [],
          },
        ]
      : savedMessages;

  const sendError =
    sendMutation.error &&
    (sendMutation.variables?.conversationId === conversationId ||
      sendMutation.variables?.conversationId === null)
      ? errorMessage(sendMutation.error, "The agent could not reply.")
      : null;

  const error =
    (conversationQuery.error
      ? errorMessage(conversationQuery.error, "Unable to load that chat.")
      : null) ?? sendError;

  const jobFailed = jobStatus === "failed";
  const pending = sendMutation.isPending || continueMutation.isPending;
  const activityText = jobFailed
    ? null
    : jobStatus && isGenerationActive(jobStatus)
      ? CREATING_ON_MODEL
      : jobStatus === "completed" &&
          (!conversationQuery.data?.activityText ||
            conversationQuery.data.activityText === CREATING_ON_MODEL)
        ? ON_MODEL_CREATED
        : (conversationQuery.data?.activityText ??
          (pending ? "Working on that look…" : null));

  return {
    conversationId,
    messages,
    pending,
    loading: conversationId !== null && conversationQuery.isLoading,
    error,
    activityText,
    jobFailed,
    jobFailureReason: jobFailed
      ? jobError?.trim() || JOB_FAILED_FALLBACK
      : null,
    jobId,
    jobStatus,
    lookGone,
    draft: conversationQuery.data?.draft ?? null,
    sendMessage,
  };
}
