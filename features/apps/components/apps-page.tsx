"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { AppCard } from "@/features/apps/components/app-card";
import { AppsSidebar } from "@/features/apps/components/apps-sidebar";
import { CAREER_APPS, GENERATION_APPS } from "@/features/apps/constants";
import type { AppCatalogItem } from "@/features/apps/constants";
import { filterTools } from "@/features/apps/filter-tools";

function readQuery(searchParams: { get: (key: string) => string | null }) {
  return searchParams.get("q") ?? "";
}

const TOOL_TABS = [
  { id: "all", label: "All tools" },
  { id: "image", label: "Image lab" },
  { id: "video", label: "Video lab" },
  { id: "career", label: "Career lab" },
] as const;

type ToolTab = (typeof TOOL_TABS)[number]["id"];

function matchesTab(app: AppCatalogItem, tab: ToolTab) {
  if (tab === "all") return true;
  if (tab === "career") return app.category === "career";
  return app.medium === tab;
}

export function AppsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryFromUrl = readQuery(searchParams);
  const [query, setQuery] = useState(queryFromUrl);
  const [tab, setTab] = useState<ToolTab>("all");

  useEffect(() => {
    setQuery(queryFromUrl);
  }, [queryFromUrl]);

  function updateQuery(next: string) {
    setQuery(next);

    const params = new URLSearchParams(window.location.search);
    if (next.trim()) {
      params.set("q", next);
    } else {
      params.delete("q");
    }

    const search = params.toString();
    const nextUrl = search ? `${pathname}?${search}` : pathname;
    router.replace(nextUrl, { scroll: false });
  }

  const generationApps = filterTools(GENERATION_APPS, query).filter((app) =>
    matchesTab(app, tab),
  );
  const careerApps = filterTools(CAREER_APPS, query).filter((app) =>
    matchesTab(app, tab),
  );
  const hasMatches = generationApps.length > 0 || careerApps.length > 0;

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-background">
      <AppsSidebar />

      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:pt-6">
        <div className="mx-auto max-w-6xl space-y-10">
          <div className="space-y-2">
            <div>
              <label htmlFor="tool-search" className="sr-only">
                Search tools
              </label>
              <Input
                id="tool-search"
                type="search"
                value={query}
                placeholder="Search tools"
                className="h-14 px-4 text-base sm:h-16 sm:text-lg"
                onChange={(event) => updateQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    updateQuery("");
                  }
                }}
              />
            </div>
            <div
              role="tablist"
              aria-label="Tool types"
              className="flex gap-1 overflow-x-auto overscroll-x-contain [scrollbar-width:none] sm:gap-1.5 [&::-webkit-scrollbar]:hidden"
            >
              {TOOL_TABS.map((item) => {
                const isActive = tab === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setTab(item.id)}
                    className={cn(
                      "shrink-0 cursor-pointer whitespace-nowrap border px-2 py-2 text-center text-sm font-medium transition-colors sm:px-4 sm:py-2.5 sm:text-base",
                      isActive
                        ? "border-link bg-link-soft text-link"
                        : "border-transparent text-foreground hover:bg-hover",
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {generationApps.length > 0 ? (
            <section className="space-y-5">
              <h2 className="text-base font-semibold uppercase leading-tight tracking-[0.12em] text-link sm:text-lg sm:tracking-[0.14em] md:text-xl lg:text-2xl lg:tracking-[0.16em]">
                Generation tools
              </h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {generationApps.map((app) => (
                  <AppCard key={app.id} app={app} variant="tool" />
                ))}
              </div>
            </section>
          ) : null}

          {careerApps.length > 0 ? (
            <section className="space-y-5">
              <h2 className="text-base font-semibold uppercase leading-tight tracking-[0.12em] text-link sm:text-lg sm:tracking-[0.14em] md:text-xl lg:text-2xl lg:tracking-[0.16em]">
                Career tools
              </h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {careerApps.map((app) => (
                  <AppCard key={app.id} app={app} variant="tool" />
                ))}
              </div>
            </section>
          ) : null}

          {hasMatches ? null : (
            <p className="text-base text-foreground">No tools match</p>
          )}
        </div>
      </main>
    </div>
  );
}
