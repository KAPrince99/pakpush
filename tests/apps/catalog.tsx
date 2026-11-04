import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppsPage } from "@/features/apps/components/apps-page";
import { GENERATION_APPS } from "@/features/apps/constants";
import { APP_ROUTES } from "@/features/auth/constants";

vi.mock("next/navigation", () => ({
  usePathname: () => "/apps",
  useSearchParams: () => new URLSearchParams(),
}));

describe("on-model app catalog", () => {
  afterEach(() => {
    cleanup();
  });

  it("lists On-Model as a live image tool", () => {
    const app = GENERATION_APPS.find((item) => item.id === "on-model");

    expect(app).toMatchObject({
      title: "On-Model",
      href: APP_ROUTES.onModel,
      status: "live",
      medium: "image",
    });
    expect(GENERATION_APPS.some((item) => item.id === "on-model")).toBe(true);
  });

  it("shows an On-Model link on All Tools", () => {
    render(<AppsPage />);

    expect(screen.getByRole("tab", { name: "All Tools" })).toBeInTheDocument();
    expect(
      screen.queryByRole("searchbox", { name: /search tools/i }),
    ).not.toBeInTheDocument();

    const links = screen.getAllByRole("link", { name: /on-model/i });

    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link).toHaveAttribute("href", "/on-model");
    }
  });
});
