"use client";

import { AgentModeSwitch } from "@/features/apps/components/agent-mode-switch";
import { ToolTabs } from "@/features/apps/components/tool-tabs";
import { useShellToolTab } from "@/hooks/apps/use-shell-tool-tab";

/** Shared Apps + Library tool tabs in the header search slot. */
export function ShellToolTabs() {
  const { enabled, tab, setTab } = useShellToolTab();

  if (!enabled) {
    return <div className="min-w-0 flex-1" />;
  }

  return (
    <div className="mx-auto flex min-w-0 w-full max-w-3xl flex-1 items-center gap-2 lg:mx-0">
      <ToolTabs
        tab={tab}
        onSelect={setTab}
        className="min-w-0 flex-1"
      />
      <AgentModeSwitch />
    </div>
  );
}
