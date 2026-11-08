import { UserButton } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ShellToolTabs } from "@/components/layout/shell-tool-tabs";
import { StudioHeaderNav } from "@/components/layout/studio-header-nav";
import { APP_ROUTES } from "@/features/auth/constants";
import { ThemeToggle } from "@/features/theme/theme-toggle";

export type AppHeaderVariant = "search" | "studio";

function ShellToolTabsFallback() {
  return (
    <div className="mx-auto h-10 min-w-0 w-full max-w-2xl flex-1 border border-foreground/25 bg-surface" />
  );
}

export function AppHeader({
  variant = "search",
}: {
  variant?: AppHeaderVariant;
}) {
  return (
    <header className="shrink-0 border border-border bg-background">
      <div className="flex w-full items-center gap-3 px-4 py-3 sm:gap-6 sm:px-6 sm:py-3.5 lg:grid lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-7 lg:px-0">
        <div className="flex w-36 shrink-0 items-center sm:w-44 lg:w-auto lg:px-7">
          <Link
            href={APP_ROUTES.apps}
            className="flex cursor-pointer items-center gap-1 text-base font-semibold tracking-tight text-foreground sm:text-lg"
          >
            <Image
              src="/pakpush-mark-v3.png"
              alt=""
              width={32}
              height={30}
              className="size-8 shrink-0"
              priority
            />
            pakpush
          </Link>
        </div>

        <div className="contents lg:flex lg:min-w-0 lg:px-[calc(2rem+1px)]">
          <div className="contents lg:mx-auto lg:flex lg:w-full lg:max-w-6xl lg:items-center lg:justify-between lg:gap-6">
            {variant === "studio" ? (
              <StudioHeaderNav />
            ) : (
              <Suspense fallback={<ShellToolTabsFallback />}>
                <ShellToolTabs />
              </Suspense>
            )}

            <div className="flex w-28 shrink-0 items-center justify-end gap-1.5 sm:w-36 sm:gap-2 lg:w-auto">
              <UserButton />
              <ThemeToggle />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
