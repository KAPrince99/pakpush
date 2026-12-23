"use client";

import { useShellAgentMode } from "@/hooks/apps/use-shell-agent-mode";
import { cn } from "@/lib/utils";

export function AgentModeSwitch() {
  const { enabled, agentMode, setAgentMode } = useShellAgentMode();

  if (!enabled) {
    return null;
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={agentMode}
      aria-label="Agent mode"
      onClick={() => setAgentMode(!agentMode)}
      className={cn(
        "inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 border px-3 text-xs font-medium transition-colors sm:text-sm",
        agentMode
          ? "border-foreground bg-foreground text-white"
          : "border-border bg-surface text-foreground hover:bg-hover",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-2 rounded-full",
          agentMode ? "bg-white" : "bg-muted",
        )}
      />
      Agent mode
    </button>
  );
}
