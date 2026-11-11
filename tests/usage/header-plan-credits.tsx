import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeaderPlanCredits } from "@/features/usage/components/header-plan-credits";
import { useUsageSummary } from "@/hooks/usage/use-usage-summary";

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

describe("HeaderPlanCredits", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    useUsageSummaryMock.mockReturnValue({
      data: {
        plan: "free",
        wallet: {
          balance: 14,
          updatedAt: "2026-06-10T12:00:00.000Z",
          periodKey: "2026-06",
        },
        period: "month",
        from: "2026-06-01T00:00:00.000Z",
        to: "2026-06-10T12:00:00.000Z",
        spentInPeriod: 6,
        entries: [],
      },
      isPending: false,
      isError: false,
      isSuccess: true,
      isFetching: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useUsageSummary>);
  });

  it("shows free plan credits and opens the upgrade modal", () => {
    renderWithQuery(<HeaderPlanCredits />);

    expect(screen.getByLabelText(/Usage, 14 Credits/i)).toHaveTextContent(
      "14 Credits",
    );
    expect(
      screen.queryByRole("link", { name: /Usage, 14 Credits/i }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Upgrade" }));
    expect(
      screen.getByRole("dialog", { name: "Need more credits?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "princeamanorkabutey@gmail.com",
      }),
    ).toHaveAttribute("href", "mailto:princeamanorkabutey@gmail.com");
    expect(screen.getByText(/Contact us/i)).toBeInTheDocument();
  });

  it("shows unlimited for pro without upgrade", () => {
    useUsageSummaryMock.mockReturnValue({
      data: {
        plan: "pro",
        wallet: {
          balance: 0,
          updatedAt: null,
          periodKey: null,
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
    } as unknown as ReturnType<typeof useUsageSummary>);

    renderWithQuery(<HeaderPlanCredits />);

    expect(
      screen.getByLabelText(/Usage, Pro\. Unlimited/i),
    ).toHaveTextContent("Pro. Unlimited");
    expect(
      screen.queryByRole("link", { name: "Upgrade" }),
    ).not.toBeInTheDocument();
  });
});
