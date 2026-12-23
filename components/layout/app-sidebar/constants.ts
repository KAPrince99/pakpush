import {
  ChartColumn,
  CloudUpload,
  FilePenLine,
  House,
  LibraryBig,
  Megaphone,
  Palette,
} from "lucide-react";
import { APPS_CATALOG } from "@/features/apps/constants";
import { APP_ROUTES } from "@/features/auth/constants";
import type { NavItem } from "@/components/layout/app-sidebar/types";

export const DESTINATIONS: readonly NavItem[] = [
  { id: "home", label: "Home", href: APP_ROUTES.apps, icon: House },
  {
    id: "library",
    label: "Library",
    href: APP_ROUTES.library,
    icon: LibraryBig,
  },
  {
    id: "drafts",
    label: "Drafts",
    href: APP_ROUTES.drafts,
    icon: FilePenLine,
  },
  { id: "brand", label: "Brand", href: APP_ROUTES.brand, icon: Palette },
  {
    id: "media-posts",
    label: "Media Posts",
    href: APP_ROUTES.mediaPosts,
    icon: Megaphone,
  },
  {
    id: "catalog",
    label: "Catalog",
    href: APP_ROUTES.catalog,
    icon: CloudUpload,
  },
  { id: "usage", label: "Usage", href: APP_ROUTES.usage, icon: ChartColumn },
];

export const TOOL_ITEMS: readonly NavItem[] = APPS_CATALOG.filter(
  (app) => app.listed,
).map((app) => ({
  id: app.id,
  label: app.title,
  icon: app.icon,
  href: app.status === "live" ? app.href : undefined,
  soon: app.status !== "live",
}));
