import type { AppCatalogItem, ToolTab } from "@/features/apps/constants";

export function filterTools(apps: readonly AppCatalogItem[], query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...apps];

  return apps.filter((app) => {
    const title = app.title.toLowerCase();
    const description = app.description.toLowerCase();
    return title.includes(needle) || description.includes(needle);
  });
}

export function matchesTab(app: AppCatalogItem, tab: ToolTab) {
  if (tab === "all") return true;
  return app.medium === tab;
}

export function filterToolsByTab(
  apps: readonly AppCatalogItem[],
  query: string,
  tab: ToolTab,
) {
  return filterTools(apps, query).filter((app) => matchesTab(app, tab));
}
