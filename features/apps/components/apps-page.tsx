"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { AppCard } from "@/features/apps/components/app-card";
import { AppsSidebar } from "@/features/apps/components/apps-sidebar";
import { CAREER_APPS, GENERATION_APPS } from "@/features/apps/constants";
import type { AppCatalogItem } from "@/features/apps/constants";
import { filterTools } from "@/features/apps/filter-tools";

const TOOL_TABS = [
  { id: "all", label: "All tools" },
  { id: "image", label: "Image lab" },
  { id: "video", label: "Video lab" },
  { id: "career", label: "Career lab" },
] as const;

type ToolTab = (typeof TOOL_TABS)[number]["id"];

const TAB_SWITCH_MS = 300;

const sectionTitleClass =
  "font-display text-sm font-bold uppercase leading-tight tracking-[0.12em] text-link sm:text-base sm:tracking-[0.14em] md:text-lg lg:text-xl lg:tracking-[0.16em]";

function ToolResults({
  tab,
  query,
  arrivalClassFor,
}: {
  tab: ToolTab;
  query: string;
  arrivalClassFor: (id: string) => string | undefined;
}) {
  const generationApps = filterTools(GENERATION_APPS, query).filter((app) =>
    matchesTab(app, tab),
  );
  const careerApps = filterTools(CAREER_APPS, query).filter((app) =>
    matchesTab(app, tab),
  );
  const hasMatches = generationApps.length > 0 || careerApps.length > 0;

  return (
    <div className="space-y-10">
      {generationApps.length > 0 ? (
        <section className="space-y-5">
          <h2
            className={cn(
              sectionTitleClass,
              arrivalClassFor("generation-title"),
            )}
          >
            Image lab
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {generationApps.map((app) => (
              <div key={app.id} className={arrivalClassFor(app.id)}>
                <AppCard app={app} variant="tool" />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {careerApps.length > 0 ? (
        <section className="space-y-5">
          <h2
            className={cn(sectionTitleClass, arrivalClassFor("career-title"))}
          >
            Career lab
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {careerApps.map((app) => (
              <div key={app.id} className={arrivalClassFor(app.id)}>
                <AppCard app={app} variant="tool" />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {hasMatches ? null : (
        <p
          className={cn("text-base text-foreground", arrivalClassFor("empty"))}
        >
          {tab === "video" && query.trim().length === 0
            ? "Video lab is coming Soon"
            : "No tools match"}
        </p>
      )}
    </div>
  );
}

function matchesTab(app: AppCatalogItem, tab: ToolTab) {
  if (tab === "all") return true;
  if (tab === "career") return app.category === "career";
  return app.medium === tab;
}

function arrivalClass(step: number, enabled = true) {
  if (!enabled) return undefined;
  const delay = Math.min(Math.max(step, 0), 12);
  return cn("apps-arrive", delay > 0 && `apps-arrive-${delay}`);
}

export function AppsPage() {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<ToolTab>("all");
  const [hasSwitched, setHasSwitched] = useState(false);
  const [outgoing, setOutgoing] = useState<ToolTab | null>(null);
  const [lockedHeight, setLockedHeight] = useState<number | null>(null);
  const [indicator, setIndicator] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const introSteps = useRef<Map<string, number> | null>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const tabListRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef(new Map<ToolTab, HTMLButtonElement>());

  useLayoutEffect(() => {
    const list = tabListRef.current;
    if (!list) return;

    function update() {
      const button = tabRefs.current.get(tab);
      if (!button) return;
      setIndicator({
        x: button.offsetLeft,
        y: button.offsetTop,
        width: button.offsetWidth,
        height: button.offsetHeight,
      });
    }

    update();
    const observer = new ResizeObserver(update);
    observer.observe(list);
    return () => observer.disconnect();
  }, [tab]);

  useEffect(() => {
    if (!outgoing) return;

    const frame = window.requestAnimationFrame(() => {
      setLockedHeight(panelRef.current?.offsetHeight ?? null);
    });
    const timeout = window.setTimeout(() => {
      setOutgoing(null);
      setLockedHeight(null);
    }, TAB_SWITCH_MS);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
    };
  }, [outgoing, tab]);

  function selectTab(next: ToolTab) {
    if (next === tab) return;
    setHasSwitched(true);

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion) {
      setOutgoing(null);
      setLockedHeight(null);
      setTab(next);
      return;
    }

    setLockedHeight(shellRef.current?.offsetHeight ?? null);
    setOutgoing(tab);
    setTab(next);
  }

  const generationApps = filterTools(GENERATION_APPS, query).filter((app) =>
    matchesTab(app, "all"),
  );
  const careerApps = filterTools(CAREER_APPS, query).filter((app) =>
    matchesTab(app, "all"),
  );

  if (introSteps.current === null) {
    const steps = new Map<string, number>();
    let step = 2;
    steps.set("generation-title", step);
    for (const app of generationApps) {
      step += 1;
      steps.set(app.id, step);
    }
    if (generationApps.length > 0) step += 1;
    steps.set("career-title", step);
    for (const app of careerApps) {
      step += 1;
      steps.set(app.id, step);
    }
    steps.set("empty", 2);
    introSteps.current = steps;
  }

  function frozenArrival(id: string) {
    if (hasSwitched) return undefined;
    const step = introSteps.current?.get(id);
    if (step === undefined) return undefined;
    return arrivalClass(step);
  }

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-background">
      <AppsSidebar />

      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:pt-6">
        <div className="mx-auto max-w-6xl space-y-10">
          <div className="space-y-2">
            <div className={arrivalClass(0)}>
              <label htmlFor="tool-search" className="sr-only">
                Search tools
              </label>
              <Input
                id="tool-search"
                type="search"
                value={query}
                placeholder="Search tools"
                className="h-14 px-4 text-base sm:h-16 sm:text-lg"
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setQuery("");
                  }
                }}
              />
            </div>
            <div
              ref={tabListRef}
              role="tablist"
              aria-label="Tool types"
              className={cn(
                "relative flex gap-1 overflow-x-auto overscroll-x-contain [scrollbar-width:none] sm:gap-1.5 [&::-webkit-scrollbar]:hidden",
                arrivalClass(1),
              )}
            >
              {indicator ? (
                <span
                  aria-hidden
                  className="pointer-events-none absolute top-0 left-0 z-0 bg-link-soft transition-[transform,width,height] duration-300 ease-out motion-reduce:transition-none"
                  style={{
                    width: indicator.width,
                    height: indicator.height,
                    transform: `translate3d(${indicator.x}px, ${indicator.y}px, 0)`,
                  }}
                />
              ) : null}
              {TOOL_TABS.map((item) => {
                const isActive = tab === item.id;

                return (
                  <button
                    key={item.id}
                    ref={(node) => {
                      if (node) tabRefs.current.set(item.id, node);
                      else tabRefs.current.delete(item.id);
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => selectTab(item.id)}
                    className={cn(
                      "relative z-10 shrink-0 cursor-pointer whitespace-nowrap border px-2 py-1 text-center text-sm font-medium transition-colors duration-300 sm:px-4 sm:py-1 sm:text-base",
                      isActive
                        ? "border-link text-link"
                        : "border-transparent text-foreground hover:bg-hover",
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            ref={shellRef}
            className={cn(
              "relative",
              lockedHeight != null &&
                "overflow-hidden transition-[height] duration-300 ease-out motion-reduce:transition-none",
            )}
            style={lockedHeight != null ? { height: lockedHeight } : undefined}
          >
            {outgoing ? (
              <div className="pointer-events-none absolute inset-x-0 top-0 apps-tab-out">
                <ToolResults
                  tab={outgoing}
                  query={query}
                  arrivalClassFor={() => undefined}
                />
              </div>
            ) : null}
            <div
              ref={panelRef}
              className={cn(outgoing && "pointer-events-none apps-tab-in")}
            >
              <ToolResults
                tab={tab}
                query={query}
                arrivalClassFor={frozenArrival}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
