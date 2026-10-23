"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { AppNewTag } from "@/features/apps/components/app-new-tag";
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
  const itemRefs = useRef(new Map<string, HTMLElement>());
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);

  const activeId =
    apps.find(
      (app) =>
        app.status === "live" &&
        (pathname === app.href || pathname.startsWith(`${app.href}/`)),
    )?.id ?? null;
  const targetId = hoveredId ?? activeId;

  useLayoutEffect(() => {
    const item = targetId ? itemRefs.current.get(targetId) : null;
    if (!item) return;
    setHighlight({
      x: item.offsetLeft,
      y: item.offsetTop,
      width: item.offsetWidth,
      height: item.offsetHeight,
    });
  }, [targetId, apps]);

  return (
    <nav
      className="relative flex flex-col gap-0.5"
      onMouseLeave={() => setHoveredId(null)}
    >
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-0 left-0 bg-hover transition-[transform,width,height,opacity] duration-300 ease-out motion-reduce:transition-none",
          targetId ? "opacity-100" : "opacity-0",
        )}
        style={
          highlight
            ? {
                width: highlight.width,
                height: highlight.height,
                transform: `translate3d(${highlight.x}px, ${highlight.y}px, 0)`,
              }
            : undefined
        }
      />
      {apps.map((app) => {
        const isLive = app.status === "live";
        const isActive = app.id === activeId;

        if (!isLive) {
          return (
            <span
              key={app.id}
              className="flex items-center justify-between px-3 py-2 text-base text-muted"
              onMouseEnter={() => setHoveredId(null)}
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
            ref={(node) => {
              if (node) itemRefs.current.set(app.id, node);
              else itemRefs.current.delete(app.id);
            }}
            href={app.href}
            onMouseEnter={() => setHoveredId(app.id)}
            className={cn(
              "relative flex items-center justify-between px-3 py-2 text-base font-medium transition-colors duration-300",
              isActive ? "text-link" : "text-foreground",
            )}
          >
            <span className="truncate">{app.title}</span>
            {app.isNew ? <AppNewTag className="ml-2" /> : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppsSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden min-h-0 w-72 shrink-0 overflow-y-auto overscroll-y-contain border-r border-border bg-surface lg:block">
      <div className="space-y-6 px-4 py-6">
        <div>
          <p className="mb-3 px-2 text-sm font-semibold uppercase tracking-[0.14em] text-link">
            Image lab
          </p>
          <AppNavList apps={GENERATION_APPS} pathname={pathname} />
        </div>
        <div>
          <p className="mb-3 px-2 text-sm font-semibold uppercase tracking-[0.14em] text-link">
            Career lab
          </p>
          <AppNavList apps={CAREER_APPS} pathname={pathname} />
        </div>
      </div>
    </aside>
  );
}
