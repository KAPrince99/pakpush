import type { LucideIcon } from "lucide-react";

export type NavAction = string;

export type NavItem = {
  id: string;
  label: string;
  href?: string;
  action?: NavAction;
  soon?: boolean;
  icon?: LucideIcon;
};
