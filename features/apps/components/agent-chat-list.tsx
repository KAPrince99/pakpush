"use client";

import { MessageSquarePlus } from "lucide-react";
import { SidebarActionItem } from "@/components/layout/app-sidebar/sidebar-action-item";
import { useAgentChatStore } from "@/features/apps/store/agent-chat-store";
import { useAgentConversations } from "@/hooks/apps/use-agent-conversations";
import { useShellAgentMode } from "@/hooks/apps/use-shell-agent-mode";
import { AppError } from "@/lib/errors";
import { cn } from "@/lib/utils";

export function AgentChatList({
  onNavigate,
}: {
  onNavigate?: () => void;
}) {
  const { agentMode } = useShellAgentMode();
  const conversationsQuery = useAgentConversations(agentMode);
  const conversationId = useAgentChatStore((state) => state.conversationId);
  const startNewChat = useAgentChatStore((state) => state.startNewChat);
  const openConversation = useAgentChatStore((state) => state.openConversation);
  const conversations = conversationsQuery.data ?? [];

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
            onNavigate?.();
          }}
        />
        {conversationsQuery.error ? (
          <p className="px-3 py-2 text-sm text-red-600">
            {conversationsQuery.error instanceof AppError
              ? conversationsQuery.error.message
              : "Unable to load chats."}
          </p>
        ) : null}
        {conversations.map((conversation) => (
          <button
            key={conversation.id}
            type="button"
            aria-current={conversationId === conversation.id ? "true" : undefined}
            onClick={() => {
              openConversation(conversation.id);
              onNavigate?.();
            }}
            className={cn(
              "relative z-10 flex w-full items-center px-3 py-2 text-left text-sm font-medium transition-colors duration-300 ease-out hover:[anchor-name:--sidebar-item] motion-reduce:transition-none",
              conversationId === conversation.id
                ? "text-link [anchor-name:--sidebar-item] group-has-[a:hover]/nav:not-hover:[anchor-name:none] group-has-[button:hover]/nav:not-hover:[anchor-name:none]"
                : "text-foreground not-supports-[anchor-name:none]:hover:bg-hover",
            )}
          >
            <span className="truncate">{conversation.title}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
