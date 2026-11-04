"use client";

import { memo } from "react";
import { TOOL_TABS, type ToolTab } from "@/features/apps/constants";
import { cn } from "@/lib/utils";

const INDICATOR_OFFSET: Record<ToolTab, string> = {
  all: "translate-x-0",
  image: "translate-x-full",
  video: "translate-x-[200%]",
};

export const ToolTabs = memo(function ToolTabs({
  tab,
  onSelect,
  className,
}: {
  tab: ToolTab;
  onSelect: (tab: ToolTab) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex justify-start", className)}>
      <div
        role="tablist"
        aria-label="Tool types"
        className="relative flex w-full max-w-md border border-foreground/25 p-1 sm:max-w-lg"
      >
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-y-1 left-1 z-0 w-[calc((100%_-_0.5rem)/3)] border border-foreground/35 bg-foreground/10 transition-transform duration-300 ease-out motion-reduce:transition-none",
            INDICATOR_OFFSET[tab],
          )}
        />
        {TOOL_TABS.map((item) => {
          const isActive = tab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelect(item.id)}
              className={cn(
                "relative z-10 min-w-0 flex-1 cursor-pointer px-3 py-1.5 text-center text-sm font-medium transition-colors duration-200 sm:px-4 sm:py-2 sm:text-base",
                isActive
                  ? "font-semibold text-foreground"
                  : "text-foreground/70 hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
});
