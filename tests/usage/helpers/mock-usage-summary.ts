import { vi } from "vitest";

const { useUsageSummaryMock } = vi.hoisted(() => ({
  useUsageSummaryMock: vi.fn(),
}));

vi.mock("@/hooks/usage/use-usage-summary", () => ({
  useUsageSummary: useUsageSummaryMock,
}));

export function mockFreeUsageSummary(balance = 20) {
  useUsageSummaryMock.mockReturnValue({
    data: {
      plan: "free",
      wallet: {
        balance,
        updatedAt: "2026-06-10T12:00:00.000Z",
        periodKey: "2026-06",
      },
      period: "month",
      from: "2026-06-01T00:00:00.000Z",
      to: "2026-06-10T12:00:00.000Z",
      spentInPeriod: 0,
      entries: [],
    },
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    refetch: vi.fn(),
  });
}

export function resetMockUsageSummary() {
  mockFreeUsageSummary();
}
