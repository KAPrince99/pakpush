import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";
import { PakpushMark } from "@/components/brand/pakpush-mark";
import { ShellToolTabs } from "@/components/layout/shell-tool-tabs";
import { StudioHeaderNav } from "@/components/layout/studio-header-nav";
import { APP_ROUTES } from "@/features/auth/constants";
import { HeaderPlanCredits } from "@/features/usage/components/header-plan-credits";

export type AppHeaderVariant = "search" | "studio";

function ShellToolTabsFallback() {
  return (
    <div className="mx-auto h-10 min-w-0 w-full max-w-2xl flex-1 bg-white/12" />
  );
}

export function AppHeader({
  variant = "search",
}: {
  variant?: AppHeaderVariant;
}) {
  return (
    <header className="app-header shrink-0 border border-[color:var(--header-border)] bg-[linear-gradient(90deg,var(--header-from)_0%,var(--header-mid)_48%,var(--header-to)_100%)]">
      <div className="flex w-full items-center gap-3 px-4 py-3 sm:gap-6 sm:px-6 sm:py-3.5 lg:grid lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-7 lg:px-0">
        <div className="flex w-36 shrink-0 items-center sm:w-44 lg:w-auto lg:px-7">
          <Link
            href={APP_ROUTES.apps}
            className="flex cursor-pointer items-center gap-1 text-base font-semibold tracking-tight text-white sm:text-lg"
          >
            <PakpushMark className="size-8" />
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

            <div className="flex min-w-0 shrink-0 items-center justify-end gap-4 sm:gap-5">
              <HeaderPlanCredits />
              <UserButton />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
