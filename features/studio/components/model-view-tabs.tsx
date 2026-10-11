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
    <div className="border-b border-border bg-surface">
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
                  ? "border-accent text-accent"
                  : "border-transparent text-muted hover:text-foreground",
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
