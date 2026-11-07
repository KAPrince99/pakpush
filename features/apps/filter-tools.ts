import type { AppCatalogItem, ToolTab } from "@/features/apps/constants";
import type { AppShowcaseSection } from "@/features/apps/showcase";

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

export function filterShowcaseSections(
  sections: readonly AppShowcaseSection[],
  query: string,
): AppShowcaseSection[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...sections];

  return sections.filter((section) => {
    if (
      section.title.toLowerCase().includes(needle) ||
      section.description.toLowerCase().includes(needle)
    ) {
      return true;
    }

    return section.cards.some(
      (card) =>
        card.title.toLowerCase().includes(needle) ||
        card.description.toLowerCase().includes(needle),
    );
  });
}
