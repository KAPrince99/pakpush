import type { LucideIcon } from "lucide-react";

export type NavItem = {
  id: string;
  label: string;
  href?: string;
  soon?: boolean;
  icon?: LucideIcon;
};
