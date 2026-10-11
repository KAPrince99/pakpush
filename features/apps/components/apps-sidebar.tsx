"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CAREER_APPS,
  GENERATION_APPS,
  type AppCatalogItem,
} from "@/features/apps/constants";
import { cn } from "@/lib/utils";

function AppNavList({
  apps,
  pathname,
}: {
  apps: AppCatalogItem[];
  pathname: string;
}) {
  return (
    <nav className="flex flex-col gap-0.5">
      {apps.map((app) => {
        const isLive = app.status === "live";
        const isActive =
          isLive &&
          (pathname === app.href || pathname.startsWith(`${app.href}/`));

        if (!isLive) {
          return (
            <span
              key={app.id}
              className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-muted"
            >
              <span className="truncate">{app.title}</span>
              <span className="ml-2 shrink-0 text-[10px] uppercase tracking-wide">
                Soon
              </span>
            </span>
          );
        }

        return (
          <Link
            key={app.id}
            href={app.href}
            className={cn(
              "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-hover text-link"
                : "text-foreground hover:bg-hover",
            )}
          >
            {app.title}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppsSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden min-h-0 w-56 shrink-0 overflow-y-auto overscroll-y-contain border-r border-border bg-surface lg:block">
      <div className="space-y-6 px-4 py-6">
        <div>
          <p className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-link">
            Generation tools
          </p>
          <AppNavList apps={GENERATION_APPS} pathname={pathname} />
        </div>
        <div>
          <p className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-link">
            Career tools
          </p>
          <AppNavList apps={CAREER_APPS} pathname={pathname} />
        </div>
      </div>
    </aside>
  );
}
