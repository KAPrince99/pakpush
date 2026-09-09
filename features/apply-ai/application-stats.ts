import type { ApplyApplicationListItem } from "@/types/apply-ai";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function getApplyApplicationStats(items: ApplyApplicationListItem[]) {
  const weekAgo = Date.now() - WEEK_MS;

  return {
    total: items.length,
    thisWeek: items.filter(
      (item) => new Date(item.createdAt).getTime() >= weekAgo,
    ).length,
    interviews: items.filter((item) => item.status === "interview").length,
  };
}
