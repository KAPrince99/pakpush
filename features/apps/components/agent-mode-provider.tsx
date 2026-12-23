"use client";

import {
  createContext,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  readPersistedAgentMode,
  subscribePersistedAgentMode,
} from "@/features/apps/agent-mode-persist";

const AgentModeServerContext = createContext(false);

export function AgentModeProvider({
  initial,
  children,
}: {
  initial: boolean;
  children: ReactNode;
}) {
  return (
    <AgentModeServerContext.Provider value={initial}>
      {children}
    </AgentModeServerContext.Provider>
  );
}

export function usePersistedAgentMode() {
  const serverValue = useContext(AgentModeServerContext);

  return useSyncExternalStore(
    subscribePersistedAgentMode,
    readPersistedAgentMode,
    () => serverValue,
  );
}
