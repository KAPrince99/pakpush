"use client";

import { ToolTabs } from "@/features/apps/components/tool-tabs";
import { useShellToolTab } from "@/hooks/apps/use-shell-tool-tab";

/** Shared Apps + Library tool tabs in the header search slot. */
export function ShellToolTabs() {
  const { enabled, tab, setTab } = useShellToolTab();

  if (!enabled) {
    return <div className="min-w-0 flex-1" />;
  }

  return (
    <ToolTabs
      tab={tab}
      onSelect={setTab}
      className="mx-auto min-w-0 w-full max-w-2xl flex-1 lg:mx-0"
    />
  );
}
