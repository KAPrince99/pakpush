import type { UsagePeriod } from "@/features/usage/constants";

function startOfUtcDay(date: Date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

/** UTC calendar month key, e.g. `2026-11`. */
export function getUtcMonthKey(now = new Date()): string {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

/** ISO week: Monday 00:00 UTC through now (or end of week if needed). */
export function getUsagePeriodRange(
  period: UsagePeriod,
  now = new Date(),
): { from: Date; to: Date } {
  const to = now;

  if (period === "month") {
    const from = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
    );
    return { from, to };
  }

  const day = startOfUtcDay(now);
  const weekday = day.getUTCDay(); // 0 Sun … 6 Sat
  const daysFromMonday = (weekday + 6) % 7;
  const from = new Date(day);
  from.setUTCDate(from.getUTCDate() - daysFromMonday);
  return { from, to };
}
