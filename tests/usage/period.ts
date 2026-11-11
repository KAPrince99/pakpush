import { describe, expect, it } from "vitest";
import { getUsagePeriodRange, getUtcMonthKey } from "@/features/usage/period";

describe("getUtcMonthKey", () => {
  it("formats the UTC calendar month", () => {
    expect(getUtcMonthKey(new Date("2026-06-10T15:30:00.000Z"))).toBe(
      "2026-06",
    );
  });
});

describe("getUsagePeriodRange", () => {
  it("starts the week on Monday UTC", () => {
    // Wednesday 2026-06-10
    const now = new Date("2026-06-10T15:30:00.000Z");
    const { from, to } = getUsagePeriodRange("week", now);

    expect(from.toISOString()).toBe("2026-06-08T00:00:00.000Z");
    expect(to.toISOString()).toBe(now.toISOString());
  });

  it("starts the month on the 1st UTC", () => {
    const now = new Date("2026-06-10T15:30:00.000Z");
    const { from, to } = getUsagePeriodRange("month", now);

    expect(from.toISOString()).toBe("2026-06-01T00:00:00.000Z");
    expect(to.toISOString()).toBe(now.toISOString());
  });

  it("treats Sunday as part of the prior Monday week", () => {
    const now = new Date("2026-06-14T08:00:00.000Z"); // Sunday
    const { from } = getUsagePeriodRange("week", now);
    expect(from.toISOString()).toBe("2026-06-08T00:00:00.000Z");
  });
});
