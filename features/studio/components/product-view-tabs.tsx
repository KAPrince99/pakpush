"use client";

import { cn } from "@/lib/utils";

export type ProductView = "glasses";

type ProductViewTabsProps = {
  value: ProductView;
};

const tabs: { id: ProductView; label: string }[] = [
  { id: "glasses", label: "Glasses" },
];

export function ProductViewTabs({ value }: ProductViewTabsProps) {
  return (
    <div className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex w-full max-w-7xl justify-center gap-1 px-4 sm:px-6">
        {tabs.map((tab) => {
          const isActive = value === tab.id;

          return (
            <span
              key={tab.id}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "border-b-2 px-4 py-3 text-sm font-medium",
                isActive
                  ? "border-zinc-900 text-zinc-900 dark:border-zinc-100 dark:text-zinc-100"
                  : "border-transparent text-zinc-500 dark:text-zinc-400",
              )}
            >
              {tab.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
