"use client";

import { memo } from "react";
import { isNavActive } from "@/components/layout/app-sidebar/is-nav-active";
import { SidebarActionItem } from "@/components/layout/app-sidebar/sidebar-action-item";
import { SidebarLinkItem } from "@/components/layout/app-sidebar/sidebar-link-item";
import { SidebarSoonItem } from "@/components/layout/app-sidebar/sidebar-soon-item";
import type {
  NavAction,
  NavItem,
} from "@/components/layout/app-sidebar/types";

export const SidebarNav = memo(function SidebarNav({
  items,
  pathname,
  onAction,
  activeAction,
}: {
  items: readonly NavItem[];
  pathname: string;
  onAction?: (action: NavAction) => void;
  activeAction?: NavAction | null;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      {items.map((item) => {
        if (item.action) {
          return (
            <SidebarActionItem
              key={item.id}
              label={item.label}
              icon={item.icon}
              isActive={activeAction === item.action}
              onClick={() => onAction?.(item.action!)}
            />
          );
        }

        if (item.soon || !item.href) {
          return (
            <SidebarSoonItem
              key={item.id}
              label={item.label}
              icon={item.icon}
            />
          );
        }

        return (
          <SidebarLinkItem
            key={item.id}
            label={item.label}
            href={item.href}
            icon={item.icon}
            isActive={isNavActive(pathname, item.href)}
          />
        );
      })}
    </div>
  );
});
