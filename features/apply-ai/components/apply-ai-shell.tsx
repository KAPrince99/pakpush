"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_ROUTES } from "@/features/auth/constants";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: APP_ROUTES.applyAi, label: "Dashboard", exact: true },
  { href: APP_ROUTES.applyAiApplicationNew, label: "New job", exact: true },
  { href: APP_ROUTES.applyAiApplications, label: "Applications", exact: false },
  { href: APP_ROUTES.applyAiProfile, label: "Profile", exact: false },
] as const;

export function ApplyAiSubnav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-950">
      {ITEMS.map((item) => {
        const isActive =
          item.href === APP_ROUTES.applyAiApplications
            ? pathname === item.href ||
              (pathname.startsWith(`${item.href}/`) &&
                pathname !== APP_ROUTES.applyAiApplicationNew)
            : item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
                : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function ApplyAiShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
      <ApplyAiSubnav />
      <div className="mt-8 space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {title}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          {description}
        </p>
      </div>
      <div className="mt-8">{children}</div>
    </div>
  );
}
