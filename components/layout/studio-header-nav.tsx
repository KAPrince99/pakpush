"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_ROUTES } from "@/features/auth/constants";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: APP_ROUTES.apps, label: "Home" },
  { href: APP_ROUTES.library, label: "Library" },
] as const;

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function StudioHeaderNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Studio"
      className="mx-auto flex min-w-0 flex-1 items-center justify-center gap-1 sm:gap-2 lg:mx-0 lg:max-w-lg lg:justify-start"
    >
      {LINKS.map((link) => {
        const active = isActive(pathname, link.href);

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "cursor-pointer px-3 py-2 text-sm font-medium transition-colors sm:px-4 sm:text-base",
              active
                ? "text-foreground"
                : "text-muted hover:text-foreground",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
