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
              className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-zinc-400 dark:text-zinc-500"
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
                ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50"
                : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100",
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
    <aside className="hidden w-56 shrink-0 border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950 lg:block">
      <div className="sticky top-0 space-y-6 px-4 py-6">
        <div>
          <p className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--landing-accent)]">
            Generation tools
          </p>
          <AppNavList apps={GENERATION_APPS} pathname={pathname} />
        </div>
        <div>
          <p className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--landing-accent)]">
            Career tools
          </p>
          <AppNavList apps={CAREER_APPS} pathname={pathname} />
        </div>
      </div>
    </aside>
  );
}
