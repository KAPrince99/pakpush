"use client";

import { memo } from "react";
import { isNavActive } from "@/components/layout/app-sidebar/is-nav-active";
import { SidebarLinkItem } from "@/components/layout/app-sidebar/sidebar-link-item";
import { SidebarSoonItem } from "@/components/layout/app-sidebar/sidebar-soon-item";
import type { NavItem } from "@/components/layout/app-sidebar/types";

export const SidebarNav = memo(function SidebarNav({
  items,
  pathname,
}: {
  items: readonly NavItem[];
  pathname: string;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      {items.map((item) =>
        item.soon || !item.href ? (
          <SidebarSoonItem
            key={item.id}
            label={item.label}
            icon={item.icon}
          />
        ) : (
          <SidebarLinkItem
            key={item.id}
            label={item.label}
            href={item.href}
            icon={item.icon}
            isActive={isNavActive(pathname, item.href)}
          />
        ),
      )}
    </div>
  );
});
