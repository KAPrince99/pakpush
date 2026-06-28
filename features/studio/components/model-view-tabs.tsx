"use client";

import { cn } from "@/lib/utils";

export type ModelView = "models" | "upload";

type ModelViewTabsProps = {
  value: ModelView;
  onChange: (value: ModelView) => void;
};

const tabs: { id: ModelView; label: string }[] = [
  { id: "models", label: "Models" },
  { id: "upload", label: "Upload custom" },
];

export function ModelViewTabs({ value, onChange }: ModelViewTabsProps) {
  return (
    <div className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex w-full max-w-7xl justify-center gap-1 px-4 sm:px-6">
        {tabs.map((tab) => {
          const isActive = value === tab.id;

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
