import { describe, expect, it } from "vitest";
import {
  formatHistoryCredits,
  groupUsageHistoryByMonthWeek,
  groupUsageHistoryByWeekday,
} from "@/features/usage/history-groups";
import type { CreditLedgerEntry } from "@/features/usage/types";

function spend(
  partial: Partial<CreditLedgerEntry> &
    Pick<CreditLedgerEntry, "id" | "createdAt" | "delta" | "tool">,
): CreditLedgerEntry {
  return {
    balanceAfter: 10,
    reason: "generation_spend",
    generationId: "g",
    imageSlot: "output",
    note: null,
    periodKey: "2026-06",
    actorId: null,
    ...partial,
  };
}

function entry(
  partial: Partial<CreditLedgerEntry> &
    Pick<CreditLedgerEntry, "id" | "createdAt" | "delta" | "reason">,
): CreditLedgerEntry {
  return {
    balanceAfter: 10,
    tool: null,
    generationId: null,
    imageSlot: null,
    note: null,
    periodKey: "2026-06",
    actorId: null,
    ...partial,
  };
}

describe("groupUsageHistoryByWeekday", () => {
  it("always lists Monday–Sunday and nests spends under the UTC weekday", () => {
    const groups = groupUsageHistoryByWeekday([
      spend({
        id: "1",
        tool: "flat_lay",
        delta: -2,
        createdAt: "2026-06-09T11:00:00.000Z", // Tuesday
      }),
      spend({
        id: "2",
        tool: "on_model",
        delta: -3,
        imageSlot: "front",
        createdAt: "2026-06-09T10:00:00.000Z", // Tuesday
      }),
    ]);

    expect(groups.map((group) => group.label)).toEqual([
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ]);

    const tuesday = groups.find((group) => group.id === "tue");
    expect(tuesday?.spent).toBe(5);
    expect(tuesday?.items).toHaveLength(2);
    expect(tuesday?.items[0]?.studio).toBe("Flat Lay");
    expect(tuesday?.items[0]?.timeLabel).toBe("11:00");
    expect(tuesday?.items[1]?.studio).toBe("On-Model · front");
  });

  it("shows refunds and adjustments without counting them as spend", () => {
    const groups = groupUsageHistoryByWeekday([
      spend({
        id: "1",
        tool: "flat_lay",
        delta: -2,
        createdAt: "2026-06-09T11:00:00.000Z",
      }),
      entry({
        id: "2",
        reason: "refund",
        delta: 3,
        note: "Goodwill",
        createdAt: "2026-06-09T12:00:00.000Z",
      }),
      entry({
        id: "3",
        reason: "adjustment",
        delta: -1,
        note: "Clawback",
        createdAt: "2026-06-09T13:00:00.000Z",
      }),
    ]);

    const tuesday = groups.find((group) => group.id === "tue");
    expect(tuesday?.spent).toBe(2);
    expect(tuesday?.items).toHaveLength(3);
    expect(tuesday?.items[0]?.studio).toBe("Adjustment · Clawback");
    expect(formatHistoryCredits(tuesday!.items[0]!)).toBe("−1 credit");
    expect(tuesday?.items[1]?.studio).toBe("Refund · Goodwill");
    expect(formatHistoryCredits(tuesday!.items[1]!)).toBe("+3 credits");
    expect(formatHistoryCredits(tuesday!.items[2]!)).toBe("2 credits");
  });
});

describe("groupUsageHistoryByMonthWeek", () => {
  it("groups spends into Week 1, Week 2, … for the month", () => {
    const groups = groupUsageHistoryByMonthWeek(
      [
        spend({
          id: "1",
          tool: "flat_lay",
          delta: -2,
          createdAt: "2026-06-02T12:00:00.000Z", // Week 1 (Mon Jun 1)
        }),
        spend({
          id: "2",
          tool: "image_reference",
          delta: -3,
          createdAt: "2026-06-10T12:00:00.000Z", // Week 2 (Mon Jun 8)
        }),
      ],
      new Date("2026-06-01T00:00:00.000Z"),
      new Date("2026-06-10T15:00:00.000Z"),
    );

    expect(groups.map((group) => group.label)).toEqual([
      "Week 1",
      "Week 2",
    ]);
    expect(groups[0]?.spent).toBe(2);
    expect(groups[0]?.items[0]?.studio).toBe("Flat Lay");
    expect(groups[1]?.spent).toBe(3);
    expect(groups[1]?.items[0]?.studio).toBe("Image Reference");
  });
});
