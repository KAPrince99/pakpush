import type { AppCatalogItem } from "@/features/apps/constants";

export function filterTools(apps: readonly AppCatalogItem[], query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...apps];

  return apps.filter((app) => {
    const title = app.title.toLowerCase();
    const description = app.description.toLowerCase();
    return title.includes(needle) || description.includes(needle);
  });
}
