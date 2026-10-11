"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_ROUTES } from "@/features/auth/constants";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: APP_ROUTES.applyAi, label: "New job" },
  { href: APP_ROUTES.applyAiCvs, label: "CVs" },
  { href: APP_ROUTES.applyAiProfile, label: "Profile" },
] as const;

function isNavActive(pathname: string, href: string) {
  if (href === APP_ROUTES.applyAi) {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function ApplyAiSubnav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 rounded-xl border border-border bg-surface p-1">
      {ITEMS.map((item) => {
        const isActive = isNavActive(pathname, item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-hover text-link"
                : "text-foreground hover:bg-hover",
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
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-muted">
          {description}
        </p>
      </div>
      <div className="mt-8">{children}</div>
    </div>
  );
}
