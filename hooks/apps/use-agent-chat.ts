"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";
import { isGenerationActive } from "@/features/generations/utils";
import { agentChatKeys } from "@/lib/query/keys";
import { useAgentChatStore } from "@/features/apps/store/agent-chat-store";
import { useShellAgentMode } from "@/hooks/apps/use-shell-agent-mode";
import { useAgentConversation } from "@/hooks/apps/use-agent-conversation";
import { useSendAgentChat } from "@/hooks/apps/use-send-agent-chat";
import { useOnModelGeneration } from "@/hooks/on-model-generations/use-on-model-generation";
import { AppError } from "@/lib/errors";
import type { PrepareContentDraft } from "@/schemas/buffer/prepare-content-draft.schema";

const CREATING_ON_MODEL = "Creating the on-model image";
const ON_MODEL_CREATED = "On-model image created";
const JOB_FAILED_FALLBACK = "The on-model image could not be created.";

function errorMessage(error: unknown, fallback: string) {
  return error instanceof AppError ? error.message : fallback;
}

export function useAgentChat() {
  const { agentMode } = useShellAgentMode();
  const queryClient = useQueryClient();
  const conversationId = useAgentChatStore((state) => state.conversationId);
  const setConversationId = useAgentChatStore((state) => state.setConversationId);
  const sendMutation = useSendAgentChat();
  const conversationQuery = useAgentConversation(
    agentMode ? conversationId : null,
  );
  const jobId = conversationQuery.data?.jobId ?? null;
  const generationQuery = useOnModelGeneration(agentMode ? jobId : null);
  const jobStatus =
    generationQuery.data?.status ?? conversationQuery.data?.jobStatus ?? null;
  useEffect(() => {
    if (!conversationId) {
      return;
    }
    const status = generationQuery.data?.status;
    if (status === "completed" || status === "failed") {
      void queryClient.invalidateQueries({
        queryKey: agentChatKeys.detail(conversationId),
      });
    }
  }, [conversationId, generationQuery.data?.status, queryClient]);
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
  const pending = sendMutation.isPending;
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
    draft: conversationQuery.data?.draft ?? null,
    sendMessage,
  };
}
