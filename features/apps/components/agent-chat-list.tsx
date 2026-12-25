"use client";

import { MessageSquarePlus, Trash2 } from "lucide-react";
import { useState } from "react";
import { SidebarActionItem } from "@/components/layout/app-sidebar/sidebar-action-item";
import { Button } from "@/components/ui/button";
import { useAgentChatStore } from "@/features/apps/store/agent-chat-store";
import { useAgentConversations } from "@/hooks/apps/use-agent-conversations";
import { useDeleteAgentConversation } from "@/hooks/apps/use-delete-agent-conversation";
import { useShellAgentMode } from "@/hooks/apps/use-shell-agent-mode";
import { AppError } from "@/lib/errors";
import { cn } from "@/lib/utils";
import type { AgentConversationSummary } from "@/schemas/agent/agent-conversation.schema";

export function AgentChatList() {
  const { agentMode } = useShellAgentMode();
  const conversationsQuery = useAgentConversations(agentMode);
  const deleteConversation = useDeleteAgentConversation();
  const conversationId = useAgentChatStore((state) => state.conversationId);
  const startNewChat = useAgentChatStore((state) => state.startNewChat);
  const openConversation = useAgentChatStore((state) => state.openConversation);
  const conversations = conversationsQuery.data ?? [];
  const [pendingDelete, setPendingDelete] =
    useState<AgentConversationSummary | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleDelete() {
    if (!pendingDelete) {
      return;
    }

    setDeleteError(null);
    try {
      await deleteConversation.mutateAsync(pendingDelete.id);
      if (conversationId === pendingDelete.id) {
        startNewChat();
      }
      setPendingDelete(null);
    } catch (error) {
      setDeleteError(
        error instanceof AppError
          ? error.message
          : "Unable to delete that chat.",
      );
    }
  }

  return (
    <div>
      <p className="mb-3 px-3 text-sm font-semibold uppercase tracking-[0.14em] text-foreground">
        Chats
      </p>
      <div className="flex flex-col gap-0.5">
        <SidebarActionItem
          label="New chat"
          icon={MessageSquarePlus}
          isActive={!conversationId}
          onClick={() => {
            startNewChat();
          }}
        />
        {conversationsQuery.error ? (
          <p className="px-3 py-2 text-sm text-red-600">
            {conversationsQuery.error instanceof AppError
              ? conversationsQuery.error.message
              : "Unable to load chats."}
          </p>
        ) : null}
        {deleteError ? (
          <p className="px-3 py-2 text-sm text-red-600">{deleteError}</p>
        ) : null}
        {conversations.map((conversation) => (
          <div
            key={conversation.id}
            className={cn(
              "relative z-10 flex w-full items-center gap-1 px-1",
              conversationId === conversation.id
                ? "text-link"
                : "text-foreground",
            )}
          >
            <button
              type="button"
              aria-current={
                conversationId === conversation.id ? "true" : undefined
              }
              onClick={() => {
                openConversation(conversation.id);
              }}
              className={cn(
                "flex min-w-0 flex-1 items-center px-2 py-2 text-left text-base font-medium transition-colors duration-300 ease-out hover:[anchor-name:--sidebar-item] motion-reduce:transition-none",
                conversationId === conversation.id
                  ? "text-link [anchor-name:--sidebar-item] group-has-[a:hover]/nav:not-hover:[anchor-name:none] group-has-[button:hover]/nav:not-hover:[anchor-name:none]"
                  : "text-foreground not-supports-[anchor-name:none]:hover:bg-hover",
              )}
            >
              <span className="truncate">{conversation.title}</span>
            </button>
            <button
              type="button"
              aria-label={`Delete ${conversation.title}`}
              className="inline-flex size-8 shrink-0 items-center justify-center text-muted hover:bg-hover hover:text-foreground"
              onClick={() => {
                setDeleteError(null);
                setPendingDelete(conversation);
              }}
            >
              <Trash2 className="size-3.5" aria-hidden />
            </button>
          </div>
        ))}
      </div>

      {pendingDelete ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Delete chat?"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => {
            if (!deleteConversation.isPending) {
              setPendingDelete(null);
            }
          }}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border bg-elevated p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-foreground">
              Delete this chat?
            </h3>
            <p className="mt-2 text-sm leading-6 text-muted">
              {pendingDelete.title} will be removed. Drafts, posts, Library
              images, and catalog products stay.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={deleteConversation.isPending}
                onClick={() => setPendingDelete(null)}
              >
                Keep
              </Button>
              <Button
                type="button"
                disabled={deleteConversation.isPending}
                className="bg-red-600 text-white hover:bg-red-500"
                onClick={() => {
                  void handleDelete();
                }}
              >
                {deleteConversation.isPending ? "Deleting…" : "Delete"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
