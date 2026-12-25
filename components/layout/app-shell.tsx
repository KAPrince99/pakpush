"use client";

import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { PushDock } from "@/features/apps/components/push-dock";
import { isStudioRoute } from "@/features/auth/constants";
import { cn } from "@/lib/utils";

type AppShellProps = {
  children: ReactNode;
  /** Extra classes on the apps/main hanging panel. */
  mainClassName?: string;
};

export function AppShell({ children, mainClassName }: AppShellProps) {
  const pathname = usePathname();
  const sidebar = !isStudioRoute(pathname);

  return (
    <div className="flex h-full flex-col overflow-hidden gap-5 bg-surface p-5 sm:gap-6 sm:p-6 lg:gap-7 lg:p-8">
      <AppHeader variant={sidebar ? "search" : "studio"} />
      <div className="flex min-h-0 flex-1 gap-5 sm:gap-6 lg:gap-7">
        {sidebar ? <AppSidebar /> : null}
        <div
          className={cn(
            "relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background outline-none",
            mainClassName,
          )}
        >
          {children}
          <Suspense fallback={null}>
            <PushDock />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
