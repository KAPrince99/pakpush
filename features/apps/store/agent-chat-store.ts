"use client";

import { create } from "zustand";
import {
  readPersistedAgentChatId,
  writePersistedAgentChatId,
} from "@/features/apps/agent-chat-persist";

type AgentChatStore = {
  conversationId: string | null;
  hydrated: boolean;
  hydrate: (conversationId: string | null) => void;
  startNewChat: () => void;
  openConversation: (conversationId: string) => void;
  setConversationId: (conversationId: string | null) => void;
};

export const useAgentChatStore = create<AgentChatStore>((set) => ({
  conversationId: null,
  hydrated: false,
  hydrate: (conversationId) =>
    set((state) => {
      if (state.hydrated) {
        return state;
      }

      return {
        conversationId:
          typeof document === "undefined"
            ? conversationId
            : readPersistedAgentChatId(),
        hydrated: true,
      };
    }),
  startNewChat: () => {
    writePersistedAgentChatId(null);
    set({ conversationId: null, hydrated: true });
  },
  openConversation: (conversationId) => {
    writePersistedAgentChatId(conversationId);
    set({ conversationId, hydrated: true });
  },
  setConversationId: (conversationId) => {
    writePersistedAgentChatId(conversationId);
    set({ conversationId, hydrated: true });
  },
}));
