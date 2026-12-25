import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppsPage } from "@/features/apps/components/apps-page";
import { GENERATION_APPS } from "@/features/apps/constants";
import { APP_ROUTES } from "@/features/auth/constants";

vi.mock("next/navigation", () => ({
  usePathname: () => "/apps",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace: vi.fn() }),
}));

vi.mock("@/hooks/on-model-generations/use-on-model-generation", () => ({
  useOnModelGeneration: () => ({ data: null }),
}));

describe("flat-lay app catalog", () => {
  afterEach(() => {
    cleanup();
  });

  it("lists Flat Lay as a live image tool", () => {
    const app = GENERATION_APPS.find((item) => item.id === "flat-lay");

    expect(app).toMatchObject({
      title: "Flat Lay",
      href: APP_ROUTES.flatLay,
      status: "live",
      medium: "image",
    });
    expect(GENERATION_APPS[0]?.id).toBe("flat-lay");
  });

  it("shows a Flat Lay link on the apps page", () => {
    render(<AppsPage />);

    expect(
      screen.queryByRole("tab", { name: "All Tools" }),
    ).not.toBeInTheDocument();

    const links = screen.getAllByRole("link", { name: /flat lay/i });

    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link).toHaveAttribute("href", "/flat-lay");
    }
  });
});
