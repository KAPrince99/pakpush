"use client";

import { cn } from "@/lib/utils";

export type ProductView = "glasses" | "upload";

type ProductViewTabsProps = {
  value: ProductView;
  onChange?: (value: ProductView) => void;
  allowUpload?: boolean;
};

const catalogTab = { id: "glasses" as const, label: "Glasses" };
const uploadTab = { id: "upload" as const, label: "Upload custom" };

export function ProductViewTabs({
  value,
  onChange,
  allowUpload = false,
}: ProductViewTabsProps) {
  const tabs = allowUpload ? [catalogTab, uploadTab] : [catalogTab];

  return (
    <div className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex w-full max-w-7xl justify-center gap-1 px-4 sm:px-6">
        {tabs.map((tab) => {
          const isActive = value === tab.id;

          if (!onChange) {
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
          }

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "cursor-pointer border-b-2 px-4 py-3 text-sm font-medium transition-colors",
                isActive
                  ? "border-zinc-900 text-zinc-900 dark:border-zinc-100 dark:text-zinc-100"
                  : "border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
