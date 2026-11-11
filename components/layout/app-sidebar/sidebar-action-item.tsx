"use client";

import type { LucideIcon } from "lucide-react";
import { memo } from "react";
import { cn } from "@/lib/utils";

export const SidebarActionItem = memo(function SidebarActionItem({
  label,
  icon: Icon,
  isActive,
  onClick,
}: {
  label: string;
  icon?: LucideIcon;
  isActive?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive ? "true" : undefined}
      className={cn(
        "relative z-10 flex w-full items-center gap-3 px-3 py-2 text-left text-base font-medium transition-colors duration-300 ease-out hover:[anchor-name:--sidebar-item] motion-reduce:transition-none",
        isActive
          ? "text-link [anchor-name:--sidebar-item] group-has-[a:hover]/nav:not-hover:[anchor-name:none] group-has-[button:hover]/nav:not-hover:[anchor-name:none]"
          : "text-foreground not-supports-[anchor-name:none]:hover:bg-hover",
      )}
    >
      {Icon ? (
        <Icon aria-hidden className="size-[18px] shrink-0" strokeWidth={1.75} />
      ) : null}
      <span className="truncate">{label}</span>
    </button>
  );
});
