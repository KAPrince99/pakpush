"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { memo } from "react";
import { cn } from "@/lib/utils";

export const SidebarLinkItem = memo(function SidebarLinkItem({
  label,
  href,
  icon: Icon,
  isActive,
}: {
  label: string;
  href: string;
  icon?: LucideIcon;
  isActive: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "relative z-10 flex items-center gap-3 px-3 py-2 text-base font-medium transition-colors duration-300 ease-out hover:[anchor-name:--sidebar-item] motion-reduce:transition-none",
        isActive
          ? "text-link [anchor-name:--sidebar-item] group-has-[a:hover]/nav:not-hover:[anchor-name:none]"
          : "text-foreground not-supports-[anchor-name:none]:hover:bg-hover",
      )}
    >
      {Icon ? (
        <Icon
          aria-hidden
          className={cn(
            "size-[18px] shrink-0",
            isActive && "fill-current",
          )}
          strokeWidth={1.75}
        />
      ) : null}
      <span className="truncate">{label}</span>
    </Link>
  );
});
