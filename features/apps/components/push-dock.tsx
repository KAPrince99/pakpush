"use client";

import { useEffect } from "react";
import { AgentChatShell } from "@/features/apps/components/agent-chat-shell";
import { PushLauncher } from "@/features/apps/components/push-launcher";
import { useShellAgentMode } from "@/hooks/apps/use-shell-agent-mode";

export function PushDock() {
  const { enabled, agentMode, setAgentMode } = useShellAgentMode();

  useEffect(() => {
    if (enabled && agentMode) {
      document.documentElement.dataset.pushOpen = "true";
    } else {
      delete document.documentElement.dataset.pushOpen;
    }

    return () => {
      delete document.documentElement.dataset.pushOpen;
    };
  }, [agentMode, enabled]);

  if (!enabled) {
    if (!agentMode) {
      return null;
    }

    return (
      <div hidden>
        <AgentChatShell onClose={() => setAgentMode(false)} />
      </div>
    );
  }

  if (agentMode) {
    return (
      <div className="push-box-in absolute top-3 right-3 bottom-3 z-10 flex w-[min(30rem,calc(100%-1.5rem))]">
        <AgentChatShell onClose={() => setAgentMode(false)} />
      </div>
    );
  }

  return <PushLauncher open={false} onToggle={() => setAgentMode(true)} />;
}
