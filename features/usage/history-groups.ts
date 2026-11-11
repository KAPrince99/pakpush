import { CREDIT_TOOL_LABELS } from "@/features/usage/constants";
import type { CreditLedgerEntry } from "@/features/usage/types";

export type UsageHistoryItem = {
  id: string;
  studio: string;
  timeLabel: string;
  /** Spend magnitude, or signed delta for adjustment/refund. */
  credits: number;
  /** When true, credits are shown with an explicit +/− sign. */
  signed: boolean;
  countsTowardSpend: boolean;
  createdAt: string;
};

export type UsageHistoryGroup = {
  id: string;
  label: string;
  spent: number;
  items: UsageHistoryItem[];
};

const WEEKDAY_ORDER = [
  { id: "mon", label: "Monday", utcDay: 1 },
  { id: "tue", label: "Tuesday", utcDay: 2 },
  { id: "wed", label: "Wednesday", utcDay: 3 },
  { id: "thu", label: "Thursday", utcDay: 4 },
  { id: "fri", label: "Friday", utcDay: 5 },
  { id: "sat", label: "Saturday", utcDay: 6 },
  { id: "sun", label: "Sunday", utcDay: 0 },
] as const;

const HISTORY_REASONS = new Set([
  "generation_spend",
  "adjustment",
  "refund",
]);

function startOfUtcDay(date: Date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function mondayOfUtcWeek(date: Date) {
  const day = startOfUtcDay(date);
  const weekday = day.getUTCDay();
  const daysFromMonday = (weekday + 6) % 7;
  day.setUTCDate(day.getUTCDate() - daysFromMonday);
  return day;
}

function formatTimeUtc(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

function studioLabel(entry: CreditLedgerEntry) {
  if (entry.reason === "refund") {
    return entry.note?.trim() ? `Refund · ${entry.note.trim()}` : "Refund";
  }

  if (entry.reason === "adjustment") {
    return entry.note?.trim()
      ? `Adjustment · ${entry.note.trim()}`
      : "Adjustment";
  }

  if (!entry.tool) {
    return "Generation";
  }

  const tool = CREDIT_TOOL_LABELS[entry.tool];
  if (entry.imageSlot === "front") {
    return `${tool} · front`;
  }
  if (entry.imageSlot === "back") {
    return `${tool} · back`;
  }
  return tool;
}

function toHistoryItem(entry: CreditLedgerEntry): UsageHistoryItem {
  const isSpend = entry.reason === "generation_spend";

  return {
    id: entry.id,
    studio: studioLabel(entry),
    timeLabel: formatTimeUtc(entry.createdAt),
    credits: isSpend ? Math.abs(entry.delta) : entry.delta,
    signed: !isSpend,
    countsTowardSpend: isSpend,
    createdAt: entry.createdAt,
  };
}

function historyEntries(entries: CreditLedgerEntry[]) {
  return entries
    .filter((entry) => HISTORY_REASONS.has(entry.reason))
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
}

function groupSpent(items: UsageHistoryItem[]) {
  return items.reduce(
    (sum, item) => (item.countsTowardSpend ? sum + item.credits : sum),
    0,
  );
}

export function formatHistoryCredits(item: UsageHistoryItem) {
  if (!item.signed) {
    return `${item.credits} credit${item.credits === 1 ? "" : "s"}`;
  }

  const amount = Math.abs(item.credits);
  const sign = item.credits > 0 ? "+" : "−";
  return `${sign}${amount} credit${amount === 1 ? "" : "s"}`;
}

/**
 * This week: Monday–Sunday always listed (accordion).
 */
export function groupUsageHistoryByWeekday(
  entries: CreditLedgerEntry[],
): UsageHistoryGroup[] {
  const rows = historyEntries(entries);
  const byDay = new Map<number, UsageHistoryItem[]>();

  for (const entry of rows) {
    const utcDay = new Date(entry.createdAt).getUTCDay();
    const list = byDay.get(utcDay) ?? [];
    list.push(toHistoryItem(entry));
    byDay.set(utcDay, list);
  }

  return WEEKDAY_ORDER.map((day) => {
    const items = byDay.get(day.utcDay) ?? [];
    return {
      id: day.id,
      label: day.label,
      spent: groupSpent(items),
      items,
    };
  });
}

/**
 * This month: Monday-based weeks labeled Week 1, Week 2, …
 */
export function groupUsageHistoryByMonthWeek(
  entries: CreditLedgerEntry[],
  monthFrom: Date,
  now = new Date(),
): UsageHistoryGroup[] {
  const monthStart = startOfUtcDay(monthFrom);
  const rangeEnd = startOfUtcDay(now);
  const firstMonday = mondayOfUtcWeek(monthStart);

  const weekStarts: Date[] = [];
  for (
    let cursor = new Date(firstMonday);
    cursor.getTime() <= rangeEnd.getTime();
    cursor.setUTCDate(cursor.getUTCDate() + 7)
  ) {
    const weekEnd = new Date(cursor);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
    // Skip weeks that end before the month starts.
    if (weekEnd.getTime() < monthStart.getTime()) {
      continue;
    }
    // Skip weeks that start after now.
    if (cursor.getTime() > rangeEnd.getTime()) {
      break;
    }
    weekStarts.push(new Date(cursor));
  }

  const rows = historyEntries(entries);
  const groups: UsageHistoryGroup[] = weekStarts.map((weekStart, index) => {
    const weekEnd = new Date(weekStart);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);

    const items = rows
      .filter((entry) => {
        const created = new Date(entry.createdAt).getTime();
        return (
          created >= weekStart.getTime() &&
          created < weekEnd.getTime() &&
          created >= monthStart.getTime()
        );
      })
      .map(toHistoryItem);

    return {
      id: `week-${index + 1}`,
      label: `Week ${index + 1}`,
      spent: groupSpent(items),
      items,
    };
  });

  return groups;
}
