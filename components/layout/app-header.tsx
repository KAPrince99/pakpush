"use client";

import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_ROUTES } from "@/features/auth/constants";
import { ThemeToggle } from "@/features/theme/theme-toggle";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "All Tools", href: APP_ROUTES.apps },
  { label: "Library", href: APP_ROUTES.library },
  { label: "ApplyAI", href: APP_ROUTES.applyAi },
] as const;

export function AppHeader() {
  const pathname = usePathname();
  const alignWithSearch = pathname === APP_ROUTES.apps;

  return (
    <header className="sticky top-0 z-20 shrink-0 border-b border-border bg-surface">
      <div
        className={cn(
          "flex w-full items-center justify-between gap-3 px-4 py-3 sm:gap-8 sm:px-6 sm:py-4 lg:gap-16 xl:gap-24",
          alignWithSearch &&
            "lg:grid lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-center lg:gap-0 lg:px-0 xl:gap-0",
        )}
      >
        <div
          className={cn(
            "flex shrink-0 items-center",
            alignWithSearch && "lg:px-6",
          )}
        >
          <Link
            href={APP_ROUTES.apps}
            className="cursor-pointer text-base font-semibold tracking-tight text-foreground sm:text-lg"
          >
            PakStudios
          </Link>
        </div>
        <div
          className={cn(
            "flex min-w-0 flex-1 items-center justify-between gap-3 sm:gap-8",
            alignWithSearch && "lg:px-8",
          )}
        >
          <div
            className={cn(
              "contents",
              alignWithSearch &&
                "lg:mx-auto lg:flex lg:w-full lg:min-w-0 lg:max-w-6xl lg:items-center lg:justify-between lg:gap-8",
            )}
          >
            <nav className="flex min-w-0 flex-1 items-center justify-start gap-0.5 overflow-x-auto overscroll-x-contain [scrollbar-width:none] sm:gap-1 [&::-webkit-scrollbar]:hidden">
              {NAV_ITEMS.map((item) => {
                const isActive =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-2 py-1.5 text-sm font-medium transition-colors sm:px-3",
                      isActive ? " text-link" : "text-foreground ",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2">
              <UserButton />
              <ThemeToggle />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
