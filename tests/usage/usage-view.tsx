import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UsageView } from "@/features/usage/components/usage-view";
import { useUsageSummary } from "@/hooks/usage/use-usage-summary";
import type { UsageSummary } from "@/features/usage/types";

vi.mock("@/hooks/usage/use-usage-summary", () => ({
  useUsageSummary: vi.fn(),
}));

const useUsageSummaryMock = vi.mocked(useUsageSummary);

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

const weekSummary: UsageSummary = {
  plan: "free",
  wallet: {
    balance: 14,
    updatedAt: "2026-06-10T12:00:00.000Z",
    periodKey: "2026-06",
  },
  period: "week",
  from: "2026-06-08T00:00:00.000Z",
  to: "2026-06-10T12:00:00.000Z",
  spentInPeriod: 6,
  entries: [
    {
      id: "1",
      delta: -2,
      balanceAfter: 14,
      reason: "generation_spend",
      tool: "flat_lay",
      generationId: "g1",
      imageSlot: "output",
      note: null,
      periodKey: "2026-06",
      actorId: null,
      createdAt: "2026-06-09T11:00:00.000Z",
    },
    {
      id: "2",
      delta: -3,
      balanceAfter: 16,
      reason: "generation_spend",
      tool: "on_model",
      generationId: "g2",
      imageSlot: "front",
      note: null,
      periodKey: "2026-06",
      actorId: null,
      createdAt: "2026-06-09T10:00:00.000Z",
    },
  ],
};

describe("UsageView", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    useUsageSummaryMock.mockImplementation((period) => {
      if (period === "month") {
        return {
          data: {
            ...weekSummary,
            period: "month",
            from: "2026-06-01T00:00:00.000Z",
            spentInPeriod: 5,
            entries: weekSummary.entries,
          },
          isPending: false,
          isError: false,
          isSuccess: true,
          isFetching: false,
          refetch: vi.fn(),
        } as unknown as ReturnType<typeof useUsageSummary>;
      }

      return {
        data: weekSummary,
        isPending: false,
        isError: false,
        isSuccess: true,
        isFetching: false,
        refetch: vi.fn(),
      } as unknown as ReturnType<typeof useUsageSummary>;
    });
  });

  it("shows weekday accordion and expands day details", () => {
    renderWithQuery(<UsageView />);

    expect(screen.getByText(/Plan · Free/)).toBeInTheDocument();
    expect(screen.getByText("14")).toBeInTheDocument();
    expect(screen.getByText(/6 credits used this week/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Monday/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Tuesday/i }),
    ).toBeInTheDocument();

    expect(screen.queryByText("Flat Lay")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Tuesday/i }));
    expect(screen.getByText("Flat Lay")).toBeInTheDocument();
    expect(screen.getByText("On-Model · front")).toBeInTheDocument();
    expect(screen.getByText("11:00 UTC")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Tuesday/i }));
    expect(screen.queryByText("Flat Lay")).not.toBeInTheDocument();
  });

  it("switches to month weeks accordion", () => {
    renderWithQuery(<UsageView />);

    fireEvent.click(screen.getByRole("tab", { name: "This month" }));

    expect(useUsageSummaryMock).toHaveBeenCalledWith("month");
    expect(screen.getByText(/5 credits used this month/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Week 1/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Week 2/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Week 2/i }));
    expect(screen.getByText("Flat Lay")).toBeInTheDocument();
  });

  it("shows unlimited for pro plan", () => {
    useUsageSummaryMock.mockReturnValue({
      data: {
        ...weekSummary,
        plan: "pro",
        entries: [],
      },
      isPending: false,
      isError: false,
      isSuccess: true,
      isFetching: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useUsageSummary>);

    renderWithQuery(<UsageView />);

    expect(screen.getByText(/Plan · Pro/)).toBeInTheDocument();
    expect(screen.getByText("Unlimited")).toBeInTheDocument();
  });
});
