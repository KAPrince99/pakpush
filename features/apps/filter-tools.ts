import type { ToolTab } from "@/features/apps/constants";
import type { AppShowcaseSection } from "@/features/apps/showcase";

export function matchesToolTab(sectionId: string, tab: ToolTab) {
  if (tab === "all") return true;
  return sectionId === tab;
}

export function filterShowcaseSections(
  sections: readonly AppShowcaseSection[],
  tab: ToolTab = "all",
): AppShowcaseSection[] {
  return sections.filter((section) => matchesToolTab(section.id, tab));
}
