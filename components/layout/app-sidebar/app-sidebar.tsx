"use client";

import { usePathname } from "next/navigation";
import { memo } from "react";
import {
  DESTINATIONS,
  TOOL_ITEMS,
} from "@/components/layout/app-sidebar/constants";
import { SidebarHoverHighlight } from "@/components/layout/app-sidebar/sidebar-hover-highlight";
import { SidebarNav } from "@/components/layout/app-sidebar/sidebar-nav";
import { AgentChatList } from "@/features/apps/components/agent-chat-list";
import { useShellAgentMode } from "@/hooks/apps/use-shell-agent-mode";

export const AppSidebar = memo(function AppSidebar() {
  const pathname = usePathname();
  const { agentMode } = useShellAgentMode();

  return (
    <aside className="scrollbar-none hidden min-h-0 w-72 shrink-0 overflow-y-auto overscroll-y-contain border border-border bg-chrome lg:block">
      <nav className="group/nav relative space-y-8 px-4 pb-6 pt-0">
        <SidebarNav items={DESTINATIONS} pathname={pathname} />
        {agentMode ? (
          <AgentChatList />
        ) : (
          <div>
            <p className="mb-3 px-3 text-sm font-semibold uppercase tracking-[0.14em] text-foreground">
              Explore Tools
            </p>
            <SidebarNav items={TOOL_ITEMS} pathname={pathname} />
          </div>
        )}
        <SidebarHoverHighlight />
      </nav>
    </aside>
  );
});
