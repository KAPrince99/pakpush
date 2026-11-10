import type { ReactNode } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { BufferConnectionWarmup } from "@/features/buffer/components/buffer-connection-warmup";
import { cn } from "@/lib/utils";

type AppShellProps = {
  children: ReactNode;
  /** Destination + Explore Tools sidebar. Off for studio shells. */
  sidebar?: boolean;
  /** Extra classes on the apps/main hanging panel. */
  mainClassName?: string;
};

export function AppShell({
  children,
  sidebar = false,
  mainClassName,
}: AppShellProps) {
  return (
    <div className="flex h-full flex-col overflow-hidden gap-5 bg-surface p-5 sm:gap-6 sm:p-6 lg:gap-7 lg:p-8">
      <BufferConnectionWarmup />
      <AppHeader variant={sidebar ? "search" : "studio"} />
      <div className="flex min-h-0 flex-1 gap-5 sm:gap-6 lg:gap-7">
        {sidebar ? <AppSidebar /> : null}
        <div
          className={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background outline-none",
            mainClassName,
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
